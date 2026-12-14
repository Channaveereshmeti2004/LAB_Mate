from io import BytesIO
from pathlib import Path

from flask import (
    Blueprint,
    Response,
    abort,
    current_app,
    flash,
    g,
    redirect,
    render_template,
    request,
    send_file,
    send_from_directory,
    url_for,
)

from models import Bookmark, Program, ProgramView, StudentProgress, db, utcnow
from routes import login_required

programs_bp = Blueprint("programs", __name__)

LANG_EXTENSIONS = {
    "c": "c",
    "c++": "cpp",
    "cpp": "cpp",
    "python": "py",
    "java": "java",
    "javascript": "js",
    "sql": "sql",
    "html": "html",
    "css": "css",
    "bash": "sh",
    "verilog": "v",
}


def _ensure_program_accessible(program: Program) -> None:
    if program.status == "Published":
        return
    if (
        g.current_user
        and g.current_user.is_faculty
        and program.subject
        and program.subject.created_by == g.current_user.id
    ):
        return
    abort(403, description="This laboratory program is not published yet.")


@programs_bp.route("/programs/<int:program_id>")
def view_program(program_id: int):
    program = db.get_or_404(Program, program_id)
    _ensure_program_accessible(program)

    if g.current_user and g.current_user.is_student:
        db.session.add(ProgramView(student_id=g.current_user.id, program_id=program.id))
        db.session.commit()

    is_bookmarked = False
    is_completed = False
    if g.current_user:
        is_bookmarked = (
            Bookmark.query.filter_by(student_id=g.current_user.id, program_id=program.id).first()
            is not None
        )
        progress = StudentProgress.query.filter_by(
            student_id=g.current_user.id, program_id=program.id
        ).first()
        is_completed = bool(progress and progress.completion_status)

    published_siblings = (
        Program.query.filter_by(subject_id=program.subject_id, status="Published")
        .order_by(Program.experiment_number.asc())
        .all()
    )
    prev_program = None
    next_program = None
    for idx, sibling in enumerate(published_siblings):
        if sibling.id == program.id:
            if idx > 0:
                prev_program = published_siblings[idx - 1]
            if idx + 1 < len(published_siblings):
                next_program = published_siblings[idx + 1]
            break

    return render_template(
        "student/program_detail.html",
        program=program,
        code_lines=program.code_lines(),
        algorithm_steps=program.algorithm_steps(),
        is_bookmarked=is_bookmarked,
        is_completed=is_completed,
        prev_program=prev_program,
        next_program=next_program,
    )


@programs_bp.route("/programs/<int:program_id>/bookmark", methods=["POST"])
@login_required
def toggle_bookmark(program_id: int):
    program = db.get_or_404(Program, program_id)
    _ensure_program_accessible(program)

    existing = Bookmark.query.filter_by(student_id=g.current_user.id, program_id=program.id).first()
    if existing:
        db.session.delete(existing)
        flash("Bookmark removed.", "info")
    else:
        db.session.add(Bookmark(student_id=g.current_user.id, program_id=program.id))
        flash("Program bookmarked.", "success")
    db.session.commit()
    return redirect(url_for("programs.view_program", program_id=program.id))


@programs_bp.route("/programs/<int:program_id>/complete", methods=["POST"])
@login_required
def toggle_complete(program_id: int):
    program = db.get_or_404(Program, program_id)
    _ensure_program_accessible(program)

    record = StudentProgress.query.filter_by(
        student_id=g.current_user.id, program_id=program.id
    ).first()
    if record:
        record.completion_status = not record.completion_status
        record.completed_at = utcnow() if record.completion_status else None
        status_msg = "Marked as completed." if record.completion_status else "Marked as incomplete."
    else:
        db.session.add(
            StudentProgress(
                student_id=g.current_user.id,
                program_id=program.id,
                completion_status=True,
                completed_at=utcnow(),
            )
        )
        status_msg = "Marked as completed."

    db.session.commit()
    flash(status_msg, "success")
    return redirect(url_for("programs.view_program", program_id=program.id))


@programs_bp.route("/programs/<int:program_id>/download-code")
def download_code(program_id: int):
    program = db.get_or_404(Program, program_id)
    _ensure_program_accessible(program)

    ext = LANG_EXTENSIONS.get((program.programming_language or "").lower(), "txt")
    safe_code = (program.subject.subject_code or "lab").lower()
    filename = f"{safe_code}_exp{program.experiment_number}.{ext}"

    return Response(
        program.source_code or "",
        mimetype="text/plain; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@programs_bp.route("/programs/<int:program_id>/download-pdf")
def download_pdf(program_id: int):
    program = db.get_or_404(Program, program_id)
    _ensure_program_accessible(program)

    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.platypus import Paragraph, Preformatted, SimpleDocTemplate, Spacer
    except ImportError:
        flash("PDF library not installed; use Print -> Save as PDF.", "info")
        return redirect(url_for("programs.view_program", program_id=program.id))

    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, title=program.title)
    styles = getSampleStyleSheet()
    story = [
        Paragraph(f"LabMate — {program.subject.subject_name} ({program.subject.subject_code})", styles["Normal"]),
        Spacer(1, 6),
        Paragraph(f"Experiment {program.experiment_number}: {program.title}", styles["Title"]),
        Spacer(1, 10),
        Paragraph("Aim", styles["Heading2"]),
        Paragraph(program.aim or "", styles["BodyText"]),
        Spacer(1, 8),
        Paragraph("Problem Statement", styles["Heading2"]),
        Paragraph(program.problem_statement or "", styles["BodyText"]),
        Spacer(1, 8),
        Paragraph("Algorithm", styles["Heading2"]),
    ]
    for idx, step in enumerate(program.algorithm_steps(), start=1):
        story.append(Paragraph(f"{idx}. {step}", styles["BodyText"]))

    story.extend([
        Spacer(1, 8),
        Paragraph(f"Source Code ({program.programming_language})", styles["Heading2"]),
        Preformatted(program.source_code or "", styles["Code"]),
        Spacer(1, 8),
        Paragraph("Line-by-Line Explanation", styles["Heading2"]),
    ])
    for exp in program.explanations:
        line_label = f"Line {exp.start_line}" if exp.start_line == exp.end_line else f"Lines {exp.start_line}–{exp.end_line}"
        story.append(Paragraph(f"<b>{line_label}:</b> {exp.explanation}", styles["BodyText"]))

    if program.execution_walkthrough:
        story.extend([
            Spacer(1, 8),
            Paragraph("Execution Walkthrough", styles["Heading2"]),
            Paragraph(program.execution_walkthrough, styles["BodyText"]),
        ])

    if program.sample_input:
        story.extend([
            Spacer(1, 8),
            Paragraph("Sample Input", styles["Heading2"]),
            Preformatted(program.sample_input, styles["Code"]),
        ])

    story.extend([
        Spacer(1, 8),
        Paragraph("Expected Output", styles["Heading2"]),
        Preformatted(program.expected_output or "(No output specified)", styles["Code"]),
        Spacer(1, 8),
        Paragraph("Complexity Analysis", styles["Heading2"]),
        Paragraph(f"Time: {program.time_complexity} | Space: {program.space_complexity}", styles["BodyText"]),
        Paragraph(
            program.time_complexity_reasoning or program.complexity_explanation or "",
            styles["BodyText"],
        ),
    ])

    if program.space_complexity_reasoning:
        story.append(Paragraph(program.space_complexity_reasoning, styles["BodyText"]))

    viva_items = program.viva_questions
    if viva_items:
        story.extend([Spacer(1, 8), Paragraph("Viva Questions & Answers", styles["Heading2"])])
        for idx, qa in enumerate(viva_items, start=1):
            story.append(Paragraph(f"<b>Q{idx}. {qa.get('question', '')}</b>", styles["BodyText"]))
            story.append(Paragraph(qa.get("answer", ""), styles["BodyText"]))

    doc.build(story)
    buffer.seek(0)
    filename = f"{program.subject.subject_code.lower()}_exp{program.experiment_number}.pdf"
    return send_file(buffer, as_attachment=True, download_name=filename, mimetype="application/pdf")


@programs_bp.route("/programs/<int:program_id>/reference-pdf")
def download_reference_pdf(program_id: int):
    program = db.get_or_404(Program, program_id)
    _ensure_program_accessible(program)
    if not program.reference_file:
        abort(404)
    pdf_dir = Path(current_app.config["PDF_UPLOAD_FOLDER"]).resolve()
    return send_from_directory(pdf_dir, program.reference_file, as_attachment=False)


@programs_bp.route("/uploads/images/<path:filename>")
def serve_uploaded_image(filename: str):
    image_dir = Path(current_app.config["IMAGE_UPLOAD_FOLDER"]).resolve()
    return send_from_directory(image_dir, filename)
