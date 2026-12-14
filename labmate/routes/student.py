from flask import Blueprint, g, render_template, request
from sqlalchemy import or_

from models import Bookmark, Department, Notification, Program, ProgramView, SEMESTER_OPTIONS, StudentProgress, Subject, db

student_bp = Blueprint("student", __name__, url_prefix="/student")


def _available_departments() -> list[str]:
    dept_names = {d.name for d in Department.query.all()}
    for subj in Subject.query.filter_by(status="Active").all():
        if subj.department:
            dept_names.add(subj.department)
    return sorted(dept_names)


@student_bp.route("/dashboard")
def dashboard():
    all_depts = _available_departments()
    browse_all = request.args.get("browse_all", "").strip() == "1"
    requested_dept = request.args.get("department", "").strip()
    selected_semester = request.args.get("semester", "").strip()

    user_dept = (
        g.current_user.department
        if (g.current_user and g.current_user.department)
        else ""
    )

    if browse_all:
        active_department = ""
    elif requested_dept:
        active_department = requested_dept
    else:
        active_department = user_dept

    subj_query = Subject.query.filter_by(status="Active")
    if active_department:
        subj_query = subj_query.filter(Subject.department == active_department)
    if selected_semester:
        subj_query = subj_query.filter(Subject.semester == selected_semester)

    subjects = subj_query.order_by(Subject.semester.asc(), Subject.subject_name.asc()).all()

    subject_ids = [s.id for s in subjects]
    if subject_ids:
        total_published = Program.query.filter(
            Program.subject_id.in_(subject_ids),
            Program.status == "Published",
        ).count()
    else:
        total_published = 0

    completed_ids: set[int] = set()
    bookmarked_programs = []
    recent_programs = []

    if g.current_user:
        completed_ids = {
            row.program_id
            for row in StudentProgress.query.filter_by(
                student_id=g.current_user.id, completion_status=True
            ).all()
        }
        bookmarked_programs = (
            Program.query.join(Bookmark)
            .filter(Bookmark.student_id == g.current_user.id, Program.status == "Published")
            .order_by(Bookmark.created_at.desc())
            .all()
        )
        recent_views = (
            ProgramView.query.filter_by(student_id=g.current_user.id)
            .order_by(ProgramView.viewed_at.desc())
            .limit(12)
            .all()
        )
        seen = set()
        for v in recent_views:
            if v.program and v.program.status == "Published" and v.program_id not in seen:
                recent_programs.append(v.program)
                seen.add(v.program_id)

    notifications = Notification.query.order_by(Notification.created_at.desc()).limit(6).all()

    return render_template(
        "student/dashboard.html",
        subjects=subjects,
        total_published=total_published,
        completed_ids=completed_ids,
        bookmarked_programs=bookmarked_programs,
        recent_programs=recent_programs,
        notifications=notifications,
        departments=all_depts,
        semesters=SEMESTER_OPTIONS,
        user_department=user_dept,
        active_department=active_department,
        selected_semester=selected_semester,
        browse_all=browse_all,
    )


@student_bp.route("/subjects")
def subjects():
    all_depts = _available_departments()
    selected_department = request.args.get("department", "").strip()
    selected_semester = request.args.get("semester", "").strip()

    query = Subject.query.filter_by(status="Active")
    if selected_department:
        query = query.filter(Subject.department == selected_department)
    if selected_semester:
        query = query.filter(Subject.semester == selected_semester)

    all_subjects = query.order_by(Subject.department.asc(), Subject.semester.asc(), Subject.subject_name.asc()).all()
    return render_template(
        "student/subjects.html",
        subjects=all_subjects,
        departments=all_depts,
        semesters=SEMESTER_OPTIONS,
        selected_department=selected_department,
        selected_semester=selected_semester,
    )


@student_bp.route("/subject/<int:subject_id>")
def subject_detail(subject_id: int):
    subject = db.get_or_404(Subject, subject_id)
    # Students see Published and Coming Soon programs, never Drafts
    visible_programs = (
        Program.query.filter(
            Program.subject_id == subject.id,
            Program.status.in_(["Published", "Coming Soon"]),
        )
        .order_by(Program.experiment_number.asc())
        .all()
    )

    completed_ids: set[int] = set()
    bookmarked_ids: set[int] = set()
    if g.current_user:
        completed_ids = {
            r.program_id
            for r in StudentProgress.query.filter_by(
                student_id=g.current_user.id, completion_status=True
            ).all()
        }
        bookmarked_ids = {
            b.program_id for b in Bookmark.query.filter_by(student_id=g.current_user.id).all()
        }

    return render_template(
        "student/subject_detail.html",
        subject=subject,
        programs=visible_programs,
        completed_ids=completed_ids,
        bookmarked_ids=bookmarked_ids,
    )


@student_bp.route("/search")
def search():
    q = request.args.get("q", "").strip()
    semester = request.args.get("semester", "").strip()
    department = request.args.get("department", "").strip()
    subject_id = request.args.get("subject_id", type=int)
    language = request.args.get("language", "").strip()
    status = request.args.get("status", "").strip()

    query = Program.query.join(Subject).filter(
        Subject.status == "Active",
        Program.status.in_(["Published", "Coming Soon"]),
    )

    if q:
        like_term = f"%{q}%"
        conditions = [
            Subject.subject_name.ilike(like_term),
            Subject.subject_code.ilike(like_term),
            Subject.department.ilike(like_term),
            Program.title.ilike(like_term),
            Program.programming_language.ilike(like_term),
        ]
        if q.isdigit():
            conditions.append(Program.experiment_number == int(q))
        query = query.filter(or_(*conditions))

    if semester:
        query = query.filter(Subject.semester == semester)
    if department:
        query = query.filter(Subject.department == department)
    if subject_id:
        query = query.filter(Program.subject_id == subject_id)
    if language:
        query = query.filter(Program.programming_language.ilike(language))
    if status in ("Published", "Coming Soon"):
        query = query.filter(Program.status == status)

    results = query.order_by(Subject.subject_name.asc(), Program.experiment_number.asc()).all()

    active_subjects = Subject.query.filter_by(status="Active").order_by(Subject.subject_name.asc()).all()
    semesters = sorted({s.semester for s in active_subjects})
    departments = _available_departments()
    languages = sorted(
        {
            p.programming_language
            for p in Program.query.filter(Program.status.in_(["Published", "Coming Soon"])).all()
            if p.programming_language
        }
    )

    return render_template(
        "student/search.html",
        results=results,
        subjects=active_subjects,
        semesters=semesters,
        departments=departments,
        languages=languages,
        filters={
            "q": q,
            "semester": semester,
            "department": department,
            "subject_id": subject_id,
            "language": language,
            "status": status,
        },
    )
