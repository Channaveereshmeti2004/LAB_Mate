from datetime import datetime, timezone
import json
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import check_password_hash, generate_password_hash

db = SQLAlchemy()

DEFAULT_DEPARTMENTS = [
    ("CSE", "CSE"),
    ("CSE-DS", "CSE (Data Science)"),
    ("CSE-AIML", "CSE (AI & ML)"),
    ("ISE", "ISE"),
    ("ECE", "ECE"),
    ("EEE", "EEE"),
    ("ME", "Mechanical Engineering"),
    ("CE", "Civil Engineering"),
]

SEMESTER_OPTIONS = [
    "Semester 1",
    "Semester 2",
    "Semester 3",
    "Semester 4",
    "Semester 5",
    "Semester 6",
    "Semester 7",
    "Semester 8",
]


def utcnow():
    return datetime.now(timezone.utc)


class Department(db.Model):
    __tablename__ = "departments"

    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(30), unique=True, nullable=False, index=True)
    name = db.Column(db.String(120), unique=True, nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="student")  # 'faculty' | 'student'
    department = db.Column(db.String(120), nullable=True)
    designation = db.Column(db.String(120), nullable=True)  # Faculty designation
    semester = db.Column(db.String(40), nullable=True)  # Student semester
    bio = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    owned_subjects = db.relationship(
        "Subject",
        back_populates="owner",
        foreign_keys="Subject.created_by",
    )
    bookmarks = db.relationship("Bookmark", back_populates="student", cascade="all, delete-orphan")
    progress_records = db.relationship("StudentProgress", back_populates="student", cascade="all, delete-orphan")
    views = db.relationship("ProgramView", back_populates="student", cascade="all, delete-orphan")

    def set_password(self, raw_password: str) -> None:
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    @property
    def is_faculty(self) -> bool:
        return self.role == "faculty"

    @property
    def is_student(self) -> bool:
        return self.role == "student"


class Subject(db.Model):
    __tablename__ = "subjects"

    id = db.Column(db.Integer, primary_key=True)
    subject_name = db.Column(db.String(160), nullable=False)
    subject_code = db.Column(db.String(40), unique=True, nullable=False, index=True)
    semester = db.Column(db.String(40), nullable=False)
    department = db.Column(db.String(120), nullable=False, index=True)
    description = db.Column(db.Text, nullable=False)
    image_filename = db.Column(db.String(255), nullable=True)
    icon_name = db.Column(db.String(60), nullable=True, default="fa-code")
    academic_year = db.Column(db.String(30), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="Active")  # 'Active' | 'Inactive'
    created_by = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    owner = db.relationship("User", back_populates="owned_subjects", foreign_keys=[created_by])
    programs = db.relationship(
        "Program",
        back_populates="subject",
        cascade="all, delete-orphan",
        order_by="Program.experiment_number.asc()",
    )

    @property
    def published_count(self) -> int:
        return sum(1 for p in self.programs if p.status == "Published")

    @property
    def coming_soon_count(self) -> int:
        return sum(1 for p in self.programs if p.status == "Coming Soon")

    @property
    def student_visible_count(self) -> int:
        return sum(1 for p in self.programs if p.status in ("Published", "Coming Soon"))


class Program(db.Model):
    __tablename__ = "programs"

    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    experiment_number = db.Column(db.Integer, nullable=False)
    title = db.Column(db.String(220), nullable=False)
    aim = db.Column(db.Text, nullable=False)
    problem_statement = db.Column(db.Text, nullable=False)
    algorithm = db.Column(db.Text, nullable=False)
    source_code = db.Column(db.Text, nullable=False, default="")
    programming_language = db.Column(db.String(60), nullable=False, default="C")
    sample_input = db.Column(db.Text, nullable=True, default="")
    expected_output = db.Column(db.Text, nullable=True, default="")
    variables_and_functions = db.Column(db.Text, nullable=True, default="")
    loops_and_conditions = db.Column(db.Text, nullable=True, default="")
    execution_walkthrough = db.Column(db.Text, nullable=True, default="")
    time_complexity = db.Column(db.String(120), nullable=True, default="O(n)")
    time_complexity_reasoning = db.Column(db.Text, nullable=True, default="")
    space_complexity = db.Column(db.String(120), nullable=True, default="O(1)")
    space_complexity_reasoning = db.Column(db.Text, nullable=True, default="")
    complexity_explanation = db.Column(db.Text, nullable=True, default="")
    viva_questions_json = db.Column(db.Text, nullable=True, default="[]")
    additional_notes = db.Column(db.Text, nullable=True, default="")
    reference_file = db.Column(db.String(255), nullable=True)
    program_image = db.Column(db.String(255), nullable=True)
    status = db.Column(db.String(20), nullable=False, default="Draft")  # 'Published' | 'Draft' | 'Coming Soon'
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    subject = db.relationship("Subject", back_populates="programs")
    explanations = db.relationship(
        "ProgramExplanation",
        back_populates="program",
        cascade="all, delete-orphan",
        order_by="ProgramExplanation.sequence_number.asc(), ProgramExplanation.start_line.asc()",
    )
    bookmarks = db.relationship("Bookmark", back_populates="program", cascade="all, delete-orphan")
    progress_records = db.relationship("StudentProgress", back_populates="program", cascade="all, delete-orphan")
    views = db.relationship("ProgramView", back_populates="program", cascade="all, delete-orphan")

    __table_args__ = (
        db.UniqueConstraint("subject_id", "experiment_number", name="uq_subject_experiment_number"),
    )

    def algorithm_steps(self) -> list[str]:
        if not self.algorithm:
            return []
        return [line.strip() for line in self.algorithm.splitlines() if line.strip()]

    def code_lines(self) -> list[str]:
        if not self.source_code:
            return []
        return self.source_code.splitlines()

    @property
    def viva_questions(self) -> list[dict[str, str]]:
        if not self.viva_questions_json:
            return []
        try:
            parsed = json.loads(self.viva_questions_json)
            if isinstance(parsed, list):
                return [
                    {
                        "question": str(item.get("question", "")).strip(),
                        "answer": str(item.get("answer", "")).strip(),
                    }
                    for item in parsed
                    if isinstance(item, dict) and item.get("question")
                ]
        except (ValueError, TypeError):
            pass
        return []

    def set_viva_questions(self, items: list[dict[str, str]]) -> None:
        cleaned = [
            {
                "question": str(item.get("question", "")).strip(),
                "answer": str(item.get("answer", "")).strip(),
            }
            for item in (items or [])
            if isinstance(item, dict) and str(item.get("question", "")).strip()
        ]
        self.viva_questions_json = json.dumps(cleaned, ensure_ascii=False)


class ProgramExplanation(db.Model):
    __tablename__ = "program_explanations"

    id = db.Column(db.Integer, primary_key=True)
    program_id = db.Column(db.Integer, db.ForeignKey("programs.id", ondelete="CASCADE"), nullable=False, index=True)
    start_line = db.Column(db.Integer, nullable=False)
    end_line = db.Column(db.Integer, nullable=False)
    explanation = db.Column(db.Text, nullable=False)
    sequence_number = db.Column(db.Integer, nullable=False, default=1)

    program = db.relationship("Program", back_populates="explanations")


class Bookmark(db.Model):
    __tablename__ = "bookmarks"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    program_id = db.Column(db.Integer, db.ForeignKey("programs.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    student = db.relationship("User", back_populates="bookmarks")
    program = db.relationship("Program", back_populates="bookmarks")

    __table_args__ = (
        db.UniqueConstraint("student_id", "program_id", name="uq_student_bookmark"),
    )


class StudentProgress(db.Model):
    __tablename__ = "student_progress"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    program_id = db.Column(db.Integer, db.ForeignKey("programs.id", ondelete="CASCADE"), nullable=False, index=True)
    completion_status = db.Column(db.Boolean, nullable=False, default=True)
    completed_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=True)

    student = db.relationship("User", back_populates="progress_records")
    program = db.relationship("Program", back_populates="progress_records")

    __table_args__ = (
        db.UniqueConstraint("student_id", "program_id", name="uq_student_progress"),
    )


class ProgramView(db.Model):
    __tablename__ = "program_views"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    program_id = db.Column(db.Integer, db.ForeignKey("programs.id", ondelete="CASCADE"), nullable=False, index=True)
    viewed_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    student = db.relationship("User", back_populates="views")
    program = db.relationship("Program", back_populates="views")


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    program_id = db.Column(db.Integer, db.ForeignKey("programs.id", ondelete="SET NULL"), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
