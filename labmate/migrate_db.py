"""Safe, non-destructive SQLite schema migration script for LabMate.

Upgrades an existing instance/labmate.db in place while preserving 100% of
existing users, subjects, programs, explanations, bookmarks, progress, and views.

Usage:
    python migrate_db.py
"""

from pathlib import Path
import sqlite3

DEFAULT_DEPARTMENTS: list[tuple[str, str]] = [
    ("CSE", "CSE"),
    ("CSE-DS", "CSE (Data Science)"),
    ("CSE-AIML", "CSE (AI & ML)"),
    ("ISE", "ISE"),
    ("ECE", "ECE"),
    ("EEE", "EEE"),
    ("ME", "Mechanical Engineering"),
    ("CE", "Civil Engineering"),
]

COLUMN_MIGRATIONS: dict[str, list[tuple[str, str]]] = {
    "users": [
        ("designation", "VARCHAR(120)"),
        ("semester", "VARCHAR(40)"),
    ],
    "subjects": [
        ("created_by", "INTEGER REFERENCES users(id) ON DELETE SET NULL"),
    ],
    "programs": [
        ("sample_input", "TEXT DEFAULT ''"),
        ("variables_and_functions", "TEXT DEFAULT ''"),
        ("loops_and_conditions", "TEXT DEFAULT ''"),
        ("execution_walkthrough", "TEXT DEFAULT ''"),
        ("time_complexity_reasoning", "TEXT DEFAULT ''"),
        ("space_complexity_reasoning", "TEXT DEFAULT ''"),
        ("viva_questions_json", "TEXT DEFAULT '[]'"),
    ],
}


def run_sqlite_migrations(db_path: str | Path) -> list[str]:
    """Run idempotent ALTER TABLE migrations directly against a SQLite file."""
    path = Path(db_path)
    if not path.exists():
        return []

    applied: list[str] = []
    conn = sqlite3.connect(str(path))
    try:
        cursor = conn.cursor()

        # Ensure departments table exists
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS departments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code VARCHAR(30) NOT NULL UNIQUE,
                name VARCHAR(120) NOT NULL UNIQUE,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )

        # Add missing columns to existing tables safely
        for table_name, columns in COLUMN_MIGRATIONS.items():
            cursor.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
                (table_name,),
            )
            if not cursor.fetchone():
                continue

            cursor.execute(f"PRAGMA table_info({table_name})")
            existing_cols = {row[1] for row in cursor.fetchall()}

            for col_name, col_def in columns:
                if col_name not in existing_cols:
                    cursor.execute(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}")
                    applied.append(f"{table_name}.{col_name}")

        # Seed default departments if absent
        for code, name in DEFAULT_DEPARTMENTS:
            cursor.execute(
                "INSERT OR IGNORE INTO departments (code, name) VALUES (?, ?)",
                (code, name),
            )

        # Normalize legacy 'Computer Science & Engineering' department label on subjects if desired?
        # Keep existing values intact, and backfill created_by only when a faculty account exists.
        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='subjects'"
        )
        if cursor.fetchone():
            cursor.execute(
                "SELECT id FROM users WHERE role = 'faculty' ORDER BY id ASC LIMIT 1"
            )
            first_faculty = cursor.fetchone()
            if first_faculty:
                cursor.execute(
                    "UPDATE subjects SET created_by = ? WHERE created_by IS NULL",
                    (first_faculty[0],),
                )
                if cursor.rowcount > 0:
                    applied.append(f"backfilled_subjects_created_by={cursor.rowcount}")

        conn.commit()
    finally:
        conn.close()

    return applied


def run_sqlalchemy_migrations() -> list[str]:
    """Run idempotent schema upgrades within an active Flask/SQLAlchemy app context."""
    from sqlalchemy import inspect, text
    from models import Department, Subject, User, db

    applied: list[str] = []
    engine = db.engine
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())

    # Create any newly added tables (e.g., departments) without dropping existing ones
    db.create_all()

    with engine.begin() as conn:
        for table_name, columns in COLUMN_MIGRATIONS.items():
            if table_name not in existing_tables:
                continue
            existing_cols = {col["name"] for col in inspector.get_columns(table_name)}
            for col_name, col_def in columns:
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}"))
                    applied.append(f"{table_name}.{col_name}")

    # Seed default departments idempotently
    for code, name in DEFAULT_DEPARTMENTS:
        if not Department.query.filter((Department.code == code) | (Department.name == name)).first():
            db.session.add(Department(code=code, name=name))

    # Preserve existing subjects and assign any unowned legacy subjects to the first faculty account if present
    first_faculty = User.query.filter_by(role="faculty").order_by(User.id.asc()).first()
    if first_faculty:
        unowned = Subject.query.filter(Subject.created_by.is_(None)).all()
        for subj in unowned:
            subj.created_by = first_faculty.id
        if unowned:
            applied.append(f"backfilled_subjects_created_by={len(unowned)}")

    db.session.commit()
    return applied


if __name__ == "__main__":
    from config import Config

    uri = Config.SQLALCHEMY_DATABASE_URI
    if uri.startswith("sqlite:///"):
        sqlite_file = uri.replace("sqlite:///", "", 1)
        changes = run_sqlite_migrations(sqlite_file)
        if changes:
            print("LabMate database migrated successfully. Applied:", ", ".join(changes))
        else:
            print("LabMate database is already up to date (no columns needed migration).")
    else:
        from app import create_app

        app = create_app()
        with app.app_context():
            changes = run_sqlalchemy_migrations()
            print("Migration complete:", changes or "already up to date")
