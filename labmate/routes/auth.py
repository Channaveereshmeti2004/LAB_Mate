import secrets
from flask import Blueprint, flash, g, redirect, render_template, request, session, url_for

from models import Department, SEMESTER_OPTIONS, User, db

auth_bp = Blueprint("auth", __name__)


def _is_safe_next_url(target: str | None) -> bool:
    return bool(target and target.startswith("/") and not target.startswith("//"))


def _get_department_names() -> list[str]:
    return [d.name for d in Department.query.order_by(Department.name.asc()).all()]


@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if g.current_user:
        return redirect(
            url_for("admin.dashboard") if g.current_user.is_faculty else url_for("student.dashboard")
        )

    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        user = User.query.filter_by(email=email).first()

        if not user or not user.check_password(password):
            flash("Invalid email or password.", "danger")
            return render_template("login.html", email=email)

        session.clear()
        session["user_id"] = user.id
        session["_csrf_token"] = secrets.token_urlsafe(32)
        session.permanent = True

        next_url = request.form.get("next") or request.args.get("next")
        if _is_safe_next_url(next_url):
            return redirect(next_url)

        flash(f"Welcome back, {user.name}.", "success")
        return redirect(url_for("admin.dashboard") if user.is_faculty else url_for("student.dashboard"))

    return render_template("login.html")


@auth_bp.route("/register", methods=["GET", "POST"])
def register():
    """Student registration with mandatory Department/Branch and Semester."""
    if g.current_user:
        return redirect(url_for("student.dashboard"))

    departments = _get_department_names()

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        department = request.form.get("department", "").strip()
        semester = request.form.get("semester", "").strip()
        password = request.form.get("password", "")
        confirm = request.form.get("confirm_password", "")

        form_ctx = {
            "name": name,
            "email": email,
            "department": department,
            "semester": semester,
            "departments": departments,
            "semesters": SEMESTER_OPTIONS,
        }

        if not name or not email or not department or not semester or not password:
            flash("All fields (name, email, department, semester, and password) are required.", "danger")
            return render_template("register.html", **form_ctx)

        if len(password) < 8:
            flash("Password must be at least 8 characters long.", "danger")
            return render_template("register.html", **form_ctx)

        if password != confirm:
            flash("Passwords do not match.", "danger")
            return render_template("register.html", **form_ctx)

        if User.query.filter_by(email=email).first():
            flash("An account with that email already exists.", "danger")
            return render_template("register.html", **form_ctx)

        student = User(
            name=name,
            email=email,
            role="student",
            department=department,
            semester=semester,
        )
        student.set_password(password)
        db.session.add(student)
        db.session.commit()

        session.clear()
        session["user_id"] = student.id
        session["_csrf_token"] = secrets.token_urlsafe(32)
        session.permanent = True

        flash("Student account created successfully.", "success")
        return redirect(url_for("student.dashboard"))

    return render_template(
        "register.html",
        departments=departments,
        semesters=SEMESTER_OPTIONS,
    )


@auth_bp.route("/register/faculty", methods=["GET", "POST"])
def register_faculty():
    """Open multi-faculty registration supporting unlimited faculty accounts."""
    if g.current_user:
        return redirect(
            url_for("admin.dashboard") if g.current_user.is_faculty else url_for("student.dashboard")
        )

    departments = _get_department_names()

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        department = request.form.get("department", "").strip()
        designation = request.form.get("designation", "").strip()
        password = request.form.get("password", "")
        confirm = request.form.get("confirm_password", "")

        form_ctx = {
            "name": name,
            "email": email,
            "department": department,
            "designation": designation,
            "departments": departments,
        }

        if not name or not email or not department or not designation or not password:
            flash("All faculty registration fields are required.", "danger")
            return render_template("register_faculty.html", **form_ctx)

        if len(password) < 8:
            flash("Password must be at least 8 characters long.", "danger")
            return render_template("register_faculty.html", **form_ctx)

        if password != confirm:
            flash("Passwords do not match.", "danger")
            return render_template("register_faculty.html", **form_ctx)

        if User.query.filter_by(email=email).first():
            flash("An account with that email already exists.", "danger")
            return render_template("register_faculty.html", **form_ctx)

        # Ensure custom department entered is registered for flexible department discovery
        if department and not Department.query.filter_by(name=department).first():
            code = "".join(ch for ch in department.upper() if ch.isalnum())[:16] or "DEPT"
            if Department.query.filter_by(code=code).first():
                code = f"{code[:12]}{Department.query.count() + 1}"
            db.session.add(Department(code=code, name=department))

        faculty = User(
            name=name,
            email=email,
            role="faculty",
            department=department,
            designation=designation,
            bio=f"{designation}, {department} Department.",
        )
        faculty.set_password(password)
        db.session.add(faculty)
        db.session.commit()

        session.clear()
        session["user_id"] = faculty.id
        session["_csrf_token"] = secrets.token_urlsafe(32)
        session.permanent = True

        flash(f"Faculty account created for {faculty.name} ({faculty.department}).", "success")
        return redirect(url_for("admin.dashboard"))

    return render_template("register_faculty.html", departments=departments)


@auth_bp.route("/setup-faculty", methods=["GET", "POST"])
def setup_faculty():
    """Legacy URL preserved: redirects directly to multi-faculty registration."""
    return redirect(url_for("auth.register_faculty"))


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()
    flash("You have been signed out.", "info")
    return redirect(url_for("index"))
