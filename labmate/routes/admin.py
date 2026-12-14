import json
from flask import Blueprint, abort, current_app, flash, g, jsonify, redirect, render_template, request, url_for
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from models import (
    Bookmark,
    Department,
    Notification,
    Program,
    ProgramExplanation,
    ProgramView,
    StudentProgress,
    Subject,
    User,
    db,
)
from routes import faculty_required, save_validated_upload
from services.ai_explainer import (
    AIExplanationError,
    generate_program_explanation,
    validate_ai_explanation_payload,
)
from services.rate_limit import SlidingWindowRateLimiter

admin_bp = Blueprint("admin", __name__, url_prefix="/admin")

VALID_PROGRAM_STATUSES = {"Published", "Draft", "Coming Soon"}
VALID_SUBJECT_STATUSES = {"Active", "Inactive"}

_ai_rate_limiter = SlidingWindowRateLimiter(max_requests=6, window_seconds=60)


def _get_owned_subject_or_403(subject_id: int) -> Subject:
    """Fetch a subject and strictly enforce that g.current_user owns it."""
    subject = db.get_or_404(Subject, subject_id)
    if subject.created_by != g.current_user.id:
        abort(403, description="Access denied: you can only manage subjects you created.")
    return subject


def _get_owned_program_or_403(program_id: int) -> Program:
    """Fetch a program and strictly enforce that its parent subject belongs to g.current_user."""
    program = db.get_or_404(Program, program_id)
    if not program.subject or program.subject.created_by != g.current_user.id:
        abort(403, description="Access denied: you can only manage programs under your own subjects.")
    return program


def _owned_subjects_query():
    return Subject.query.filter_by(created_by=g.current_user.id)


def _owned_programs_query():
    return Program.query.join(Subject).filter(Subject.created_by == g.current_user.id)


def _check_ai_rate_limit():
    _ai_rate_limiter.max_requests = current_app.config.get("AI_RATE_LIMIT_MAX_REQUESTS", 6)
    _ai_rate_limiter.window_seconds = current_app.config.get("AI_RATE_LIMIT_WINDOW_SECONDS", 60)
    return _ai_rate_limiter.check_and_record(f"faculty:{g.current_user.id}")


@admin_bp.route("/dashboard")
@faculty_required
def dashboard():
    my_subjects = _owned_subjects_query().order_by(Subject.created_at.desc()).all()
    my_programs_q = _owned_programs_query()

    total_subjects = len(my_subjects)
    total_programs = my_programs_q.count()
    published_count = my_programs_q.filter(Program.status == "Published").count()
    draft_count = my_programs_q.filter(Program.status == "Draft").count()
    coming_soon_count = my_programs_q.filter(Program.status == "Coming Soon").count()

    recent_programs = my_programs_q.order_by(Program.updated_at.desc()).limit(8).all()

    return render_template(
        "admin/dashboard.html",
        stats={
            "total_subjects": total_subjects,
            "total_programs": total_programs,
            "published": published_count,
            "draft": draft_count,
            "coming_soon": coming_soon_count,
        },
        subjects=my_subjects,
        recent_programs=recent_programs,
    )


# ─── DEPARTMENT MANAGEMENT ─────────────────────────────────────────────────────

@admin_bp.route("/departments", methods=["GET", "POST"])
@faculty_required
def departments():
    if request.method == "POST":
        code = request.form.get("code", "").strip().upper()
        name = request.form.get("name", "").strip()
        if not code or not name:
            flash("Department code and name are required.", "danger")
        elif Department.query.filter((Department.code == code) | (Department.name == name)).first():
            flash("A department with that code or name already exists.", "warning")
        else:
            db.session.add(Department(code=code, name=name))
            db.session.commit()
            flash(f"Department '{name}' added.", "success")
        return redirect(url_for("admin.departments"))

    all_depts = Department.query.order_by(Department.name.asc()).all()
    return render_template("admin/departments.html", departments=all_depts)


# ─── SUBJECT MANAGEMENT (STRICTLY OWNED BY FACULTY) ────────────────────────────

@admin_bp.route("/subjects")
@faculty_required
def subjects():
    my_subjects = _owned_subjects_query().order_by(Subject.created_at.desc()).all()
    return render_template("admin/subjects.html", subjects=my_subjects)


@admin_bp.route("/subjects/new", methods=["GET", "POST"])
@faculty_required
def create_subject():
    default_department = g.current_user.department or "CSE"

    if request.method == "POST":
        subject_name = request.form.get("subject_name", "").strip()
        subject_code = request.form.get("subject_code", "").strip().upper()
        semester = request.form.get("semester", "").strip()
        department = request.form.get("department", "").strip() or default_department
        description = request.form.get("description", "").strip()
        icon_name = request.form.get("icon_name", "fa-code").strip()
        academic_year = request.form.get("academic_year", "").strip()
        status = request.form.get("status", "Active").strip()

        if not all([subject_name, subject_code, semester, department, description, academic_year]):
            flash("All required subject fields must be completed.", "danger")
            return render_template("admin/subject_form.html", subject=None, default_department=default_department)

        if status not in VALID_SUBJECT_STATUSES:
            status = "Active"

        try:
            image_filename = save_validated_upload(request.files.get("subject_image"), "image")
        except ValueError as err:
            flash(str(err), "danger")
            return render_template("admin/subject_form.html", subject=None, default_department=default_department)

        subject = Subject(
            subject_name=subject_name,
            subject_code=subject_code,
            semester=semester,
            department=department,
            description=description,
            icon_name=icon_name or "fa-code",
            image_filename=image_filename,
            academic_year=academic_year,
            status=status,
            created_by=g.current_user.id,
        )
        try:
            db.session.add(subject)
            db.session.commit()
            flash(f"Subject '{subject.subject_name}' created under {subject.department}.", "success")
            return redirect(url_for("admin.subjects"))
        except IntegrityError:
            db.session.rollback()
            flash(f"Subject code '{subject_code}' already exists.", "danger")

    return render_template("admin/subject_form.html", subject=None, default_department=default_department)


@admin_bp.route("/subjects/<int:subject_id>/edit", methods=["GET", "POST"])
@faculty_required
def edit_subject(subject_id: int):
    subject = _get_owned_subject_or_403(subject_id)

    if request.method == "POST":
        subject.subject_name = request.form.get("subject_name", "").strip() or subject.subject_name
        subject.subject_code = request.form.get("subject_code", "").strip().upper() or subject.subject_code
        subject.semester = request.form.get("semester", "").strip() or subject.semester
        subject.department = request.form.get("department", "").strip() or subject.department
        subject.description = request.form.get("description", "").strip() or subject.description
        subject.icon_name = request.form.get("icon_name", "fa-code").strip() or "fa-code"
        subject.academic_year = request.form.get("academic_year", "").strip() or subject.academic_year
        status = request.form.get("status", "Active").strip()
        if status in VALID_SUBJECT_STATUSES:
            subject.status = status

        try:
            new_image = save_validated_upload(request.files.get("subject_image"), "image")
            if new_image:
                subject.image_filename = new_image
            db.session.commit()
            flash(f"Subject '{subject.subject_name}' updated.", "success")
            return redirect(url_for("admin.subjects"))
        except ValueError as err:
            flash(str(err), "danger")
        except IntegrityError:
            db.session.rollback()
            flash("Subject code must be unique.", "danger")

    return render_template(
        "admin/subject_form.html",
        subject=subject,
        default_department=subject.department,
    )


@admin_bp.route("/subjects/<int:subject_id>/delete", methods=["POST"])
@faculty_required
def delete_subject(subject_id: int):
    subject = _get_owned_subject_or_403(subject_id)
    name = subject.subject_name
    db.session.delete(subject)
    db.session.commit()
    flash(f"Subject '{name}' and its programs were deleted.", "info")
    return redirect(url_for("admin.subjects"))


# ─── PROGRAM MANAGEMENT (STRICTLY OWNED BY FACULTY) ────────────────────────────

@admin_bp.route("/programs")
@faculty_required
def programs():
    subject_filter = request.args.get("subject_id", type=int)
    status_filter = request.args.get("status", "").strip()

    query = _owned_programs_query()
    if subject_filter:
        query = query.filter(Program.subject_id == subject_filter)
    if status_filter in VALID_PROGRAM_STATUSES:
        query = query.filter(Program.status == status_filter)

    items = query.order_by(Subject.subject_name.asc(), Program.experiment_number.asc()).all()
    my_subjects = _owned_subjects_query().order_by(Subject.subject_name.asc()).all()
    return render_template(
        "admin/programs.html",
        programs=items,
        subjects=my_subjects,
        selected_subject=subject_filter,
        selected_status=status_filter,
    )


def _apply_explanations_from_json(program: Program, raw_json: str) -> None:
    """Safely parse and save faculty-reviewed line explanations submitted with the program form."""
    if not raw_json or not raw_json.strip():
        return
    try:
        parsed = json.loads(raw_json)
    except ValueError:
        return
    if not isinstance(parsed, list):
        return

    total_lines = max(len(program.code_lines()), 1)
    cleaned: list[tuple[int, int, str, int]] = []
    for idx, item in enumerate(parsed, start=1):
        if not isinstance(item, dict):
            continue
        try:
            start_line = int(item.get("start_line", 1))
            end_line = int(item.get("end_line", start_line))
            seq = int(item.get("sequence_number", idx))
        except (TypeError, ValueError):
            continue
        text = str(item.get("explanation", "")).strip()
        if not text:
            continue
        if start_line < 1 or start_line > total_lines or end_line < 1 or end_line > total_lines:
            continue
        if end_line < start_line:
            start_line, end_line = end_line, start_line
        cleaned.append((start_line, end_line, text, seq))

    if cleaned:
        ProgramExplanation.query.filter_by(program_id=program.id).delete()
        cleaned.sort(key=lambda r: (r[3], r[0], r[1]))
        for seq_idx, (s_line, e_line, text, _) in enumerate(cleaned, start=1):
            db.session.add(
                ProgramExplanation(
                    program_id=program.id,
                    start_line=s_line,
                    end_line=e_line,
                    explanation=text,
                    sequence_number=seq_idx,
                )
            )


def _apply_viva_from_json(program: Program, raw_viva_json: str) -> None:
    if not raw_viva_json:
        return
    try:
        parsed = json.loads(raw_viva_json)
        if isinstance(parsed, list):
            program.set_viva_questions(parsed)
    except ValueError:
        pass


@admin_bp.route("/programs/new", methods=["GET", "POST"])
@faculty_required
def create_program():
    my_subjects = _owned_subjects_query().order_by(Subject.subject_name.asc()).all()
    if not my_subjects:
        flash("Create at least one of your own subjects before adding a lab program.", "warning")
        return redirect(url_for("admin.create_subject"))

    if request.method == "POST":
        subject_id = request.form.get("subject_id", type=int)
        if not subject_id:
            flash("Please select one of your subjects.", "danger")
            return render_template("admin/program_form.html", program=None, subjects=my_subjects)

        # Enforce backend ownership on submitted subject_id
        subject = _get_owned_subject_or_403(subject_id)

        experiment_number = request.form.get("experiment_number", type=int)
        title = request.form.get("title", "").strip()
        aim = request.form.get("aim", "").strip()
        problem_statement = request.form.get("problem_statement", "").strip()
        algorithm = request.form.get("algorithm", "").strip()
        source_code = request.form.get("source_code", "")
        programming_language = request.form.get("programming_language", "C").strip()
        sample_input = request.form.get("sample_input", "")
        expected_output = request.form.get("expected_output", "")
        variables_and_functions = request.form.get("variables_and_functions", "").strip()
        loops_and_conditions = request.form.get("loops_and_conditions", "").strip()
        execution_walkthrough = request.form.get("execution_walkthrough", "").strip()
        time_complexity = request.form.get("time_complexity", "").strip()
        time_complexity_reasoning = request.form.get("time_complexity_reasoning", "").strip()
        space_complexity = request.form.get("space_complexity", "").strip()
        space_complexity_reasoning = request.form.get("space_complexity_reasoning", "").strip()
        complexity_explanation = request.form.get("complexity_explanation", "").strip()
        additional_notes = request.form.get("additional_notes", "").strip()

        submit_action = request.form.get("submit_action", "").strip()
        if submit_action == "save_draft":
            status = "Draft"
        elif submit_action == "publish":
            status = "Published"
        else:
            status = request.form.get("status", "Draft").strip()
            if status not in VALID_PROGRAM_STATUSES:
                status = "Draft"

        if not experiment_number or not title or not aim:
            flash("Experiment number, title, and aim are required.", "danger")
            return render_template("admin/program_form.html", program=None, subjects=my_subjects)

        try:
            ref_pdf = save_validated_upload(request.files.get("reference_file"), "pdf")
            prog_img = save_validated_upload(request.files.get("program_image"), "image")
        except ValueError as err:
            flash(str(err), "danger")
            return render_template("admin/program_form.html", program=None, subjects=my_subjects)

        program = Program(
            subject_id=subject.id,
            experiment_number=experiment_number,
            title=title,
            aim=aim,
            problem_statement=problem_statement or aim,
            algorithm=algorithm or "Step-by-step algorithm pending.",
            source_code=source_code,
            programming_language=programming_language or "C",
            sample_input=sample_input,
            expected_output=expected_output,
            variables_and_functions=variables_and_functions,
            loops_and_conditions=loops_and_conditions,
            execution_walkthrough=execution_walkthrough,
            time_complexity=time_complexity or "O(n)",
            time_complexity_reasoning=time_complexity_reasoning,
            space_complexity=space_complexity or "O(1)",
            space_complexity_reasoning=space_complexity_reasoning,
            complexity_explanation=complexity_explanation
            or " ".join(p for p in [time_complexity_reasoning, space_complexity_reasoning] if p),
            additional_notes=additional_notes,
            reference_file=ref_pdf,
            program_image=prog_img,
            status=status,
        )
        _apply_viva_from_json(program, request.form.get("viva_questions_json", ""))

        try:
            db.session.add(program)
            db.session.flush()
            _apply_explanations_from_json(program, request.form.get("ai_explanations_json", ""))
            if status == "Published":
                db.session.add(
                    Notification(
                        title=f"New Program Published: Exp {experiment_number}",
                        message=f"{program.title} is now live under {subject.subject_name} ({subject.department}).",
                        program_id=program.id,
                    )
                )
            db.session.commit()
            if submit_action == "preview":
                return redirect(url_for("programs.view_program", program_id=program.id))
            flash("Program saved successfully.", "success")
            return redirect(url_for("admin.manage_explanations", program_id=program.id))
        except IntegrityError:
            db.session.rollback()
            flash("An experiment with that number already exists in this subject.", "danger")

    return render_template("admin/program_form.html", program=None, subjects=my_subjects)


@admin_bp.route("/programs/<int:program_id>/edit", methods=["GET", "POST"])
@faculty_required
def edit_program(program_id: int):
    program = _get_owned_program_or_403(program_id)
    my_subjects = _owned_subjects_query().order_by(Subject.subject_name.asc()).all()
    previous_status = program.status

    if request.method == "POST":
        new_subject_id = request.form.get("subject_id", type=int) or program.subject_id
        # Verify faculty also owns the target subject
        _get_owned_subject_or_403(new_subject_id)

        program.subject_id = new_subject_id
        program.experiment_number = request.form.get("experiment_number", type=int) or program.experiment_number
        program.title = request.form.get("title", "").strip() or program.title
        program.aim = request.form.get("aim", "").strip() or program.aim
        program.problem_statement = request.form.get("problem_statement", "").strip()
        program.algorithm = request.form.get("algorithm", "").strip()
        program.source_code = request.form.get("source_code", "")
        program.programming_language = request.form.get("programming_language", "C").strip() or "C"
        program.sample_input = request.form.get("sample_input", "")
        program.expected_output = request.form.get("expected_output", "")
        program.variables_and_functions = request.form.get("variables_and_functions", "").strip()
        program.loops_and_conditions = request.form.get("loops_and_conditions", "").strip()
        program.execution_walkthrough = request.form.get("execution_walkthrough", "").strip()
        program.time_complexity = request.form.get("time_complexity", "").strip()
        program.time_complexity_reasoning = request.form.get("time_complexity_reasoning", "").strip()
        program.space_complexity = request.form.get("space_complexity", "").strip()
        program.space_complexity_reasoning = request.form.get("space_complexity_reasoning", "").strip()
        program.complexity_explanation = request.form.get("complexity_explanation", "").strip() or " ".join(
            p for p in [program.time_complexity_reasoning, program.space_complexity_reasoning] if p
        )
        program.additional_notes = request.form.get("additional_notes", "").strip()

        submit_action = request.form.get("submit_action", "").strip()
        if submit_action == "save_draft":
            program.status = "Draft"
        elif submit_action == "publish":
            program.status = "Published"
        else:
            new_status = request.form.get("status", program.status).strip()
            if new_status in VALID_PROGRAM_STATUSES:
                program.status = new_status

        _apply_viva_from_json(program, request.form.get("viva_questions_json", ""))

        try:
            ref_pdf = save_validated_upload(request.files.get("reference_file"), "pdf")
            if ref_pdf:
                program.reference_file = ref_pdf
            prog_img = save_validated_upload(request.files.get("program_image"), "image")
            if prog_img:
                program.program_image = prog_img

            _apply_explanations_from_json(program, request.form.get("ai_explanations_json", ""))

            if previous_status != "Published" and program.status == "Published":
                db.session.add(
                    Notification(
                        title=f"Program Published: Exp {program.experiment_number}",
                        message=f"{program.title} is now available under {program.subject.subject_name} ({program.subject.department}).",
                        program_id=program.id,
                    )
                )

            db.session.commit()
            if submit_action == "preview":
                return redirect(url_for("programs.view_program", program_id=program.id))
            flash("Program updated successfully.", "success")
            return redirect(url_for("admin.programs"))
        except ValueError as err:
            flash(str(err), "danger")
        except IntegrityError:
            db.session.rollback()
            flash("Experiment number must be unique within the selected subject.", "danger")

    return render_template("admin/program_form.html", program=program, subjects=my_subjects)


@admin_bp.route("/programs/<int:program_id>/status", methods=["POST"])
@faculty_required
def update_program_status(program_id: int):
    program = _get_owned_program_or_403(program_id)
    new_status = request.form.get("status", "").strip()
    if new_status not in VALID_PROGRAM_STATUSES:
        flash("Invalid status requested.", "danger")
        return redirect(url_for("admin.programs"))

    old_status = program.status
    program.status = new_status
    if old_status != "Published" and new_status == "Published":
        db.session.add(
            Notification(
                title=f"Program Published: Exp {program.experiment_number}",
                message=f"{program.title} is now live under {program.subject.subject_name}.",
                program_id=program.id,
            )
        )
    db.session.commit()
    flash(f"Program status updated to {new_status}.", "success")
    return redirect(url_for("admin.programs"))


@admin_bp.route("/programs/<int:program_id>/delete", methods=["POST"])
@faculty_required
def delete_program(program_id: int):
    program = _get_owned_program_or_403(program_id)
    title = program.title
    db.session.delete(program)
    db.session.commit()
    flash(f"Program '{title}' deleted.", "info")
    return redirect(url_for("admin.programs"))


# ─── GEMINI AI EXPLANATION ENDPOINTS (SERVER-SIDE ONLY) ────────────────────────

@admin_bp.route("/ai/generate", methods=["POST"])
@faculty_required
def ai_generate_for_editor():
    """Generate structured AI explanation from pasted code in the program editor.

    Optionally persists immediately to an existing owned program_id if provided
    and confirmed. Never deletes existing explanations if generation fails.
    """
    allowed, retry_after = _check_ai_rate_limit()
    if not allowed:
        return jsonify(
            {
                "error": f"Rate limit exceeded. Please wait {retry_after} seconds before generating another AI explanation.",
                "retry_after": retry_after,
            }
        ), 429

    payload = request.get_json(silent=True) or {}
    title = str(payload.get("title", "")).strip()
    programming_language = str(payload.get("programming_language", "C")).strip()
    source_code = str(payload.get("source_code", ""))
    program_id = payload.get("program_id")
    save_to_db = bool(payload.get("save_to_db", False))

    program = None
    if program_id is not None and str(program_id).isdigit():
        program = _get_owned_program_or_403(int(program_id))

    try:
        result = generate_program_explanation(
            title=title or (program.title if program else "Laboratory Program"),
            programming_language=programming_language or (program.programming_language if program else "C"),
            source_code=source_code,
            api_key=current_app.config.get("GEMINI_API_KEY"),
            model_name=current_app.config.get("GEMINI_MODEL"),
        )
    except AIExplanationError as exc:
        # Preserve all existing explanations intact on failure
        return jsonify({"error": str(exc)}), exc.status_code

    # If linked to an existing owned program and requested, persist into Program + ProgramExplanation
    if program is not None and save_to_db:
        program.source_code = source_code
        if result["aim"]:
            program.aim = result["aim"]
        if result["problem_statement"]:
            program.problem_statement = result["problem_statement"]
        if result["algorithm"]:
            program.algorithm = result["algorithm"]
        program.sample_input = result["sample_input"]
        program.expected_output = result["expected_output"]
        program.variables_and_functions = result["variables_and_functions"]
        program.loops_and_conditions = result["loops_and_conditions"]
        program.execution_walkthrough = result["execution_walkthrough"]
        program.time_complexity = result["time_complexity"]
        program.time_complexity_reasoning = result["time_complexity_reasoning"]
        program.space_complexity = result["space_complexity"]
        program.space_complexity_reasoning = result["space_complexity_reasoning"]
        program.complexity_explanation = result["complexity_explanation"]
        program.set_viva_questions(result["viva_questions"])

        ProgramExplanation.query.filter_by(program_id=program.id).delete()
        for item in result["line_explanations"]:
            db.session.add(
                ProgramExplanation(
                    program_id=program.id,
                    start_line=item["start_line"],
                    end_line=item["end_line"],
                    explanation=item["explanation"],
                    sequence_number=item["sequence_number"],
                )
            )
        db.session.commit()

    return jsonify({"ok": True, "data": result}), 200


# ─── LINE-BY-LINE EXPLANATION MANAGER ──────────────────────────────────────────

@admin_bp.route("/programs/<int:program_id>/explanations", methods=["GET", "POST"])
@faculty_required
def manage_explanations(program_id: int):
    program = _get_owned_program_or_403(program_id)
    total_lines = max(len(program.code_lines()), 1)

    if request.method == "POST":
        action = request.form.get("action", "add")

        if action == "add":
            start_line = request.form.get("start_line", type=int) or 1
            end_line = request.form.get("end_line", type=int) or start_line
            explanation_text = request.form.get("explanation", "").strip()
            seq = request.form.get("sequence_number", type=int) or (len(program.explanations) + 1)

            if end_line < start_line:
                end_line = start_line
            start_line = max(1, min(start_line, total_lines))
            end_line = max(start_line, min(end_line, total_lines))

            if not explanation_text:
                flash("Explanation text cannot be empty.", "danger")
            else:
                db.session.add(
                    ProgramExplanation(
                        program_id=program.id,
                        start_line=start_line,
                        end_line=end_line,
                        explanation=explanation_text,
                        sequence_number=seq,
                    )
                )
                db.session.commit()
                flash("Line explanation added.", "success")
        elif action == "edit":
            exp_id = request.form.get("explanation_id", type=int)
            exp = ProgramExplanation.query.filter_by(id=exp_id, program_id=program.id).first_or_404()
            start_line = request.form.get("start_line", type=int) or exp.start_line
            end_line = request.form.get("end_line", type=int) or start_line
            exp.start_line = max(1, min(start_line, total_lines))
            exp.end_line = max(exp.start_line, min(end_line, total_lines))
            exp.sequence_number = request.form.get("sequence_number", type=int) or exp.sequence_number
            text = request.form.get("explanation", "").strip()
            if text:
                exp.explanation = text
            db.session.commit()
            flash("Line explanation updated.", "success")
        elif action == "delete":
            exp_id = request.form.get("explanation_id", type=int)
            exp = ProgramExplanation.query.filter_by(id=exp_id, program_id=program.id).first_or_404()
            db.session.delete(exp)
            db.session.commit()
            flash("Line explanation removed.", "info")

        return redirect(url_for("admin.manage_explanations", program_id=program.id))

    return render_template("admin/explanations.html", program=program, total_lines=total_lines)


# ─── STUDENT ACTIVITY (SCOPED TO FACULTY'S OWN PROGRAMS) & PROFILE ─────────────

@admin_bp.route("/activity")
@faculty_required
def student_activity():
    my_program_ids = [p.id for p in _owned_programs_query().all()]

    student_count = User.query.filter_by(role="student").count()
    if my_program_ids:
        total_views = ProgramView.query.filter(ProgramView.program_id.in_(my_program_ids)).count()
        total_completions = StudentProgress.query.filter(
            StudentProgress.program_id.in_(my_program_ids),
            StudentProgress.completion_status.is_(True),
        ).count()
        total_bookmarks = Bookmark.query.filter(Bookmark.program_id.in_(my_program_ids)).count()
        recent_views = (
            ProgramView.query.filter(ProgramView.program_id.in_(my_program_ids))
            .order_by(ProgramView.viewed_at.desc())
            .limit(15)
            .all()
        )
        popular_programs = (
            db.session.query(Program, func.count(ProgramView.id).label("view_count"))
            .outerjoin(ProgramView, ProgramView.program_id == Program.id)
            .filter(Program.id.in_(my_program_ids))
            .group_by(Program.id)
            .order_by(func.count(ProgramView.id).desc())
            .limit(10)
            .all()
        )
    else:
        total_views = total_completions = total_bookmarks = 0
        recent_views = []
        popular_programs = []

    return render_template(
        "admin/activity.html",
        metrics={
            "students": student_count,
            "views": total_views,
            "completions": total_completions,
            "bookmarks": total_bookmarks,
        },
        recent_views=recent_views,
        popular_programs=popular_programs,
    )


@admin_bp.route("/profile", methods=["GET", "POST"])
@faculty_required
def profile():
    user = g.current_user
    if request.method == "POST":
        user.name = request.form.get("name", "").strip() or user.name
        user.department = request.form.get("department", "").strip() or user.department
        user.designation = request.form.get("designation", "").strip() or user.designation
        user.bio = request.form.get("bio", "").strip()

        current_pw = request.form.get("current_password", "")
        new_pw = request.form.get("new_password", "")
        if new_pw:
            if not user.check_password(current_pw):
                flash("Current password is incorrect.", "danger")
                return render_template("admin/profile.html", user=user)
            if len(new_pw) < 8:
                flash("New password must be at least 8 characters.", "danger")
                return render_template("admin/profile.html", user=user)
            user.set_password(new_pw)

        db.session.commit()
        flash("Profile updated successfully.", "success")
        return redirect(url_for("admin.profile"))

    return render_template("admin/profile.html", user=user)
