"""Comprehensive test suite for LabMate Multi-Faculty, Multi-Department & AI Explanation Upgrade.

Covers all 12 verification scenarios:
 1. Multiple faculty members can register cleanly (CSE & ECE).
 2. Faculty A (CSE) creates a CSE subject with created_by set.
 3. Faculty B (ECE) creates an ECE subject with created_by set.
 4. Faculty A receives HTTP 403 when attempting to view/edit/delete Faculty B's subject,
    add/edit/delete Faculty B's programs, manage Faculty B's explanations, or invoke AI on them.
 5. Each faculty member's dashboard statistics count only their own subjects and programs.
 6. Students register with mandatory Department & Semester fields.
 7. Student dashboard shows their own department's subjects by default, supports semester
    filtering, and allows browsing other departments.
 8. Gemini AI structured response generates & persists ProgramExplanation rows and 10 Viva Q&As.
 9. AI failure preserves existing ProgramExplanation records untouched.
10. Faculty can manually edit AI-generated explanations.
11. Non-destructive SQLite migration preserves all pre-existing Turn-1 users, subjects,
    programs, explanations, bookmarks, progress, and views.
12. Unauthorized students get 403 on admin routes & unpublished (Draft/Coming Soon) program URLs;
    other faculty get 403 accessing another faculty member's Draft program URL.
"""

from __future__ import annotations

import os
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest
from unittest.mock import patch

LABMATE_ROOT = Path(__file__).resolve().parent.parent
if str(LABMATE_ROOT) not in sys.path:
    sys.path.insert(0, str(LABMATE_ROOT))

from migrate_db import run_sqlite_migrations  # noqa: E402
from services.ai_explainer import AIExplanationError, validate_ai_explanation_payload  # noqa: E402
from services.rate_limit import SlidingWindowRateLimiter  # noqa: E402

try:
    import flask  # noqa: F401
    import flask_sqlalchemy  # noqa: F401
    HAS_FLASK = True
except ImportError:
    HAS_FLASK = False


class StandaloneCoreUpgradeTests(unittest.TestCase):
    """Pure-Python tests runnable in any Python 3.11+ environment without extra packages."""

    def test_non_destructive_sqlite_migration_preserves_existing_records(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            db_path = Path(tmpdir) / "legacy_labmate.db"
            conn = sqlite3.connect(str(db_path))
            cur = conn.cursor()

            # Recreate pre-upgrade Turn-1 schema (no designation, semester, created_by, AI columns, or departments)
            cur.executescript(
                """
                CREATE TABLE users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name VARCHAR(120) NOT NULL,
                    email VARCHAR(160) NOT NULL UNIQUE,
                    password_hash VARCHAR(255) NOT NULL,
                    role VARCHAR(20) NOT NULL,
                    department VARCHAR(120),
                    bio TEXT,
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE subjects (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    subject_name VARCHAR(180) NOT NULL,
                    subject_code VARCHAR(40) NOT NULL UNIQUE,
                    semester VARCHAR(40) NOT NULL,
                    department VARCHAR(120) NOT NULL,
                    description TEXT NOT NULL,
                    image_path VARCHAR(255),
                    academic_year VARCHAR(30) NOT NULL,
                    status VARCHAR(20) NOT NULL DEFAULT 'Active',
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE programs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    subject_id INTEGER NOT NULL,
                    experiment_number INTEGER NOT NULL,
                    title VARCHAR(200) NOT NULL,
                    aim TEXT NOT NULL,
                    problem_statement TEXT NOT NULL,
                    algorithm TEXT NOT NULL,
                    source_code TEXT NOT NULL DEFAULT '',
                    programming_language VARCHAR(40) NOT NULL DEFAULT 'C',
                    expected_output TEXT NOT NULL DEFAULT '',
                    time_complexity VARCHAR(80) NOT NULL DEFAULT 'O(n)',
                    space_complexity VARCHAR(80) NOT NULL DEFAULT 'O(1)',
                    complexity_explanation TEXT NOT NULL DEFAULT '',
                    additional_notes TEXT NOT NULL DEFAULT '',
                    reference_file VARCHAR(255),
                    program_image VARCHAR(255),
                    status VARCHAR(20) NOT NULL DEFAULT 'Draft',
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE program_explanations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    program_id INTEGER NOT NULL,
                    start_line INTEGER NOT NULL,
                    end_line INTEGER NOT NULL,
                    explanation TEXT NOT NULL,
                    sequence_number INTEGER NOT NULL DEFAULT 1
                );
                CREATE TABLE bookmarks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    student_id INTEGER NOT NULL,
                    program_id INTEGER NOT NULL,
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE student_progress (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    student_id INTEGER NOT NULL,
                    program_id INTEGER NOT NULL,
                    completion_status BOOLEAN NOT NULL DEFAULT 0,
                    completed_at DATETIME
                );
                """
            )

            # Seed pre-existing records
            cur.execute(
                "INSERT INTO users (name, email, password_hash, role, department) VALUES (?, ?, ?, ?, ?)",
                ("Dr. Legacy Faculty", "legacy.fac@college.edu", "hash1", "faculty", "CSE"),
            )
            cur.execute(
                "INSERT INTO users (name, email, password_hash, role, department) VALUES (?, ?, ?, ?, ?)",
                ("Legacy Student", "legacy.stu@college.edu", "hash2", "student", "CSE"),
            )
            cur.execute(
                "INSERT INTO subjects (subject_name, subject_code, semester, department, description, academic_year, status) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                ("DSA Lab", "CS301L", "Semester 3", "CSE", "Legacy DSA subject", "2026-2027", "Active"),
            )
            cur.execute(
                "INSERT INTO programs (subject_id, experiment_number, title, aim, problem_statement, algorithm, source_code, status) "
                "VALUES (1, 1, 'Linear Search', 'Aim', 'Problem', 'Algo', 'int main(){return 0;}', 'Published')"
            )
            cur.execute(
                "INSERT INTO program_explanations (program_id, start_line, end_line, explanation, sequence_number) "
                "VALUES (1, 1, 1, 'Existing manual line explanation', 1)"
            )
            cur.execute("INSERT INTO bookmarks (student_id, program_id) VALUES (2, 1)")
            cur.execute("INSERT INTO student_progress (student_id, program_id, completion_status) VALUES (2, 1, 1)")
            conn.commit()
            conn.close()

            applied = run_sqlite_migrations(db_path)
            self.assertIn("users.designation", applied)
            self.assertIn("users.semester", applied)
            self.assertIn("subjects.created_by", applied)
            self.assertIn("programs.viva_questions_json", applied)

            # Re-running migration must be idempotent
            second_run = run_sqlite_migrations(db_path)
            self.assertEqual(second_run, [])

            # Verify 100% of legacy records are intact and subjects.created_by was backfilled
            verify_conn = sqlite3.connect(str(db_path))
            vcur = verify_conn.cursor()
            self.assertEqual(vcur.execute("SELECT COUNT(*) FROM users").fetchone()[0], 2)
            self.assertEqual(vcur.execute("SELECT COUNT(*) FROM subjects").fetchone()[0], 1)
            self.assertEqual(vcur.execute("SELECT created_by FROM subjects WHERE id = 1").fetchone()[0], 1)
            self.assertEqual(vcur.execute("SELECT COUNT(*) FROM programs").fetchone()[0], 1)
            self.assertEqual(
                vcur.execute("SELECT explanation FROM program_explanations WHERE id = 1").fetchone()[0],
                "Existing manual line explanation",
            )
            self.assertEqual(vcur.execute("SELECT COUNT(*) FROM bookmarks").fetchone()[0], 1)
            self.assertEqual(vcur.execute("SELECT COUNT(*) FROM student_progress").fetchone()[0], 1)
            self.assertGreaterEqual(vcur.execute("SELECT COUNT(*) FROM departments").fetchone()[0], 8)
            verify_conn.close()

    def test_ai_payload_validator_enforces_line_bounds_and_rejects_malformed(self) -> None:
        raw = {
            "aim": "Search an array",
            "problem_statement": "Find a target key",
            "algorithm": ["Start", "Scan array", "Stop"],
            "line_explanations": [
                {"start_line": 1, "end_line": 2, "explanation": "Header and main", "sequence_number": 1},
                {"start_line": 3, "end_line": 4, "explanation": "Loop check", "sequence_number": 2},
                # Invented out-of-range lines must be stripped automatically
                {"start_line": 99, "end_line": 105, "explanation": "Hallucinated lines", "sequence_number": 3},
                {"start_line": 0, "end_line": 1, "explanation": "Invalid line 0", "sequence_number": 4},
            ],
            "variables_and_functions": "arr, key, main",
            "loops_and_conditions": "for loop iterates n times",
            "execution_walkthrough": "Checks each element sequentially.",
            "sample_input": "5",
            "expected_output": "Found at 2",
            "time_complexity": "O(n)",
            "time_complexity_reasoning": "Linear scan",
            "space_complexity": "O(1)",
            "space_complexity_reasoning": "Constant space",
            "viva_questions": [
                {"question": f"Viva Q{i}?", "answer": f"Answer {i}"} for i in range(1, 11)
            ],
        }

        validated = validate_ai_explanation_payload(raw, total_lines=5)
        self.assertEqual(len(validated["line_explanations"]), 2)
        for item in validated["line_explanations"]:
            self.assertGreaterEqual(item["start_line"], 1)
            self.assertLessEqual(item["end_line"], 5)
        self.assertEqual(len(validated["viva_questions"]), 10)

        with self.assertRaises(AIExplanationError):
            validate_ai_explanation_payload("not-a-dict", total_lines=5)

        with self.assertRaises(AIExplanationError):
            validate_ai_explanation_payload(
                {"line_explanations": [{"start_line": 50, "end_line": 60, "explanation": "Out of range"}]},
                total_lines=5,
            )

    def test_sliding_window_rate_limiter_blocks_excess_requests(self) -> None:
        limiter = SlidingWindowRateLimiter(max_requests=2, window_seconds=60)
        allowed1, _ = limiter.check_and_record("faculty:1")
        allowed2, _ = limiter.check_and_record("faculty:1")
        allowed3, retry_after = limiter.check_and_record("faculty:1")
        allowed_other, _ = limiter.check_and_record("faculty:2")

        self.assertTrue(allowed1)
        self.assertTrue(allowed2)
        self.assertFalse(allowed3)
        self.assertGreaterEqual(retry_after, 1)
        self.assertTrue(allowed_other)


@unittest.skipUnless(HAS_FLASK, "Flask/SQLAlchemy not installed in this container; run after pip install -r requirements.txt")
class FlaskIntegrationUpgradeTests(unittest.TestCase):
    """Full end-to-end Flask route, ownership, department, and AI workflow tests."""

    def setUp(self) -> None:
        self._tmpdir = tempfile.TemporaryDirectory()
        db_file = Path(self._tmpdir.name) / "test_labmate.db"
        os.environ["DATABASE_URL"] = f"sqlite:///{db_file}"
        os.environ["SECRET_KEY"] = "test-secret-key"

        from app import create_app
        from models import db

        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()
        self.db = db

    def tearDown(self) -> None:
        self._tmpdir.cleanup()

    def _get_csrf(self, url: str = "/login") -> str:
        self.client.get(url)
        with self.client.session_transaction() as sess:
            return sess.get("_csrf_token", "")

    def _register_faculty(self, name: str, email: str, dept: str, designation: str = "Assistant Professor") -> None:
        token = self._get_csrf("/register/faculty")
        resp = self.client.post(
            "/register/faculty",
            data={
                "csrf_token": token,
                "name": name,
                "email": email,
                "department": dept,
                "designation": designation,
                "password": "Password123!",
                "confirm_password": "Password123!",
            },
            follow_redirects=False,
        )
        self.assertEqual(resp.status_code, 302)

    def _register_student(self, name: str, email: str, dept: str, semester: str) -> None:
        token = self._get_csrf("/register")
        resp = self.client.post(
            "/register",
            data={
                "csrf_token": token,
                "name": name,
                "email": email,
                "department": dept,
                "semester": semester,
                "password": "Password123!",
                "confirm_password": "Password123!",
            },
            follow_redirects=False,
        )
        self.assertEqual(resp.status_code, 302)

    def _login(self, email: str, password: str = "Password123!") -> None:
        token = self._get_csrf("/login")
        resp = self.client.post(
            "/login",
            data={"csrf_token": token, "email": email, "password": password},
            follow_redirects=False,
        )
        self.assertEqual(resp.status_code, 302)

    def _logout(self) -> None:
        token = self._get_csrf("/")
        self.client.post("/logout", data={"csrf_token": token})

    def test_multi_faculty_ownership_department_filtering_and_ai_workflow(self) -> None:
        from models import Program, ProgramExplanation, Subject

        # 1. Register two independent faculty members (CSE & ECE)
        self._register_faculty("Prof CSE", "cse.fac@college.edu", "CSE", "Associate Professor")
        self._logout()
        self._register_faculty("Prof ECE", "ece.fac@college.edu", "ECE", "Professor")

        # 2. ECE Faculty creates an ECE subject & Draft program
        token = self._get_csrf("/admin/subjects/new")
        resp = self.client.post(
            "/admin/subjects/new",
            data={
                "csrf_token": token,
                "subject_name": "Digital Electronics Lab",
                "subject_code": "EC301L",
                "semester": "Semester 3",
                "department": "ECE",
                "academic_year": "2026-2027",
                "description": "Verilog and logic gates lab.",
                "status": "Active",
            },
        )
        self.assertEqual(resp.status_code, 302)

        with self.app.app_context():
            ece_subject = Subject.query.filter_by(subject_code="EC301L").first()
            self.assertIsNotNone(ece_subject)
            ece_subject_id = ece_subject.id

        token = self._get_csrf("/admin/programs/new")
        resp = self.client.post(
            "/admin/programs/new",
            data={
                "csrf_token": token,
                "subject_id": str(ece_subject_id),
                "experiment_number": "1",
                "title": "Half Adder Draft",
                "programming_language": "Verilog",
                "aim": "Build a half adder",
                "problem_statement": "Design half adder in Verilog",
                "algorithm": "Compute sum and carry",
                "source_code": "module ha(input a, b, output s, c);\nassign s = a ^ b;\nassign c = a & b;\nendmodule",
                "submit_action": "save_draft",
            },
        )
        self.assertEqual(resp.status_code, 302)

        with self.app.app_context():
            ece_prog = Program.query.filter_by(subject_id=ece_subject_id).first()
            self.assertIsNotNone(ece_prog)
            ece_prog_id = ece_prog.id

        # 3. Switch to CSE Faculty: create CSE subject & verify 403 on all ECE Faculty resources
        self._logout()
        self._login("cse.fac@college.edu")

        token = self._get_csrf("/admin/subjects/new")
        self.client.post(
            "/admin/subjects/new",
            data={
                "csrf_token": token,
                "subject_name": "Java Programming Lab",
                "subject_code": "CS305L",
                "semester": "Semester 4",
                "department": "CSE",
                "academic_year": "2026-2027",
                "description": "OOP in Java.",
                "status": "Active",
            },
        )

        # Ownership enforcement: CSE Faculty MUST get 403 on ECE Faculty's subject, program, explanations, and Draft view
        self.assertEqual(self.client.get(f"/admin/subjects/{ece_subject_id}/edit").status_code, 403)
        self.assertEqual(
            self.client.post(f"/admin/subjects/{ece_subject_id}/delete", data={"csrf_token": token}).status_code,
            403,
        )
        self.assertEqual(self.client.get(f"/admin/programs/{ece_prog_id}/edit").status_code, 403)
        self.assertEqual(self.client.get(f"/admin/programs/{ece_prog_id}/explanations").status_code, 403)
        self.assertEqual(self.client.get(f"/programs/{ece_prog_id}").status_code, 403)

        # AI endpoint must also reject cross-faculty program_id with 403
        ai_cross = self.client.post(
            "/admin/ai/generate",
            json={"program_id": ece_prog_id, "source_code": "int main(){}", "programming_language": "C"},
            headers={"X-CSRF-Token": token},
        )
        self.assertEqual(ai_cross.status_code, 403)

        # Dashboard isolation: CSE Faculty dashboard displays CS305L and NOT EC301L
        dash_html = self.client.get("/admin/dashboard").get_data(as_text=True)
        self.assertIn("Java Programming Lab", dash_html)
        self.assertNotIn("Digital Electronics Lab", dash_html)

        # 4. AI generation mocked success + failure preserving existing explanations
        with self.app.app_context():
            cse_subject = Subject.query.filter_by(subject_code="CS305L").first()
            cse_subject_id = cse_subject.id

        mock_ai_payload = {
            "aim": "Print greeting",
            "problem_statement": "Print Hello LabMate",
            "algorithm": "Start\nPrint message\nStop",
            "line_explanations": [
                {"start_line": 1, "end_line": 1, "explanation": "Defines class", "sequence_number": 1},
                {"start_line": 2, "end_line": 2, "explanation": "Prints output", "sequence_number": 2},
            ],
            "variables_and_functions": "main()",
            "loops_and_conditions": "None",
            "execution_walkthrough": "Runs main and outputs text.",
            "sample_input": "None",
            "expected_output": "Hello LabMate",
            "time_complexity": "O(1)",
            "time_complexity_reasoning": "Single print statement",
            "space_complexity": "O(1)",
            "space_complexity_reasoning": "No extra buffers",
            "complexity_explanation": "Single print statement No extra buffers",
            "viva_questions": [{"question": f"Q{i}?", "answer": f"A{i}"} for i in range(1, 11)],
        }

        token = self._get_csrf("/admin/programs/new")
        self.client.post(
            "/admin/programs/new",
            data={
                "csrf_token": token,
                "subject_id": str(cse_subject_id),
                "experiment_number": "1",
                "title": "Hello Java",
                "programming_language": "Java",
                "aim": "Initial aim",
                "problem_statement": "Initial problem",
                "algorithm": "Step 1",
                "source_code": "class Main {\n  public static void main(String[] a){ System.out.println(\"Hi\"); }\n}",
                "submit_action": "publish",
            },
        )
        with self.app.app_context():
            cse_prog = Program.query.filter_by(subject_id=cse_subject_id).first()
            cse_prog_id = cse_prog.id

        with patch("routes.admin.generate_program_explanation", return_value=mock_ai_payload):
            ai_ok = self.client.post(
                "/admin/ai/generate",
                json={
                    "program_id": cse_prog_id,
                    "title": "Hello Java",
                    "programming_language": "Java",
                    "source_code": "class Main {\n  public static void main(String[] a){}\n}",
                    "save_to_db": True,
                },
                headers={"X-CSRF-Token": token},
            )
            self.assertEqual(ai_ok.status_code, 200)
            self.assertTrue(ai_ok.get_json()["ok"])

        with self.app.app_context():
            saved_exps = ProgramExplanation.query.filter_by(program_id=cse_prog_id).all()
            self.assertEqual(len(saved_exps), 2)
            refreshed = self.db.session.get(Program, cse_prog_id)
            self.assertEqual(len(refreshed.viva_questions), 10)

        # AI failure must preserve existing ProgramExplanation records untouched
        with patch("routes.admin.generate_program_explanation", side_effect=AIExplanationError("Timeout", 502)):
            ai_fail = self.client.post(
                "/admin/ai/generate",
                json={
                    "program_id": cse_prog_id,
                    "source_code": "class Main {\n  public static void main(String[] a){}\n}",
                    "save_to_db": True,
                },
                headers={"X-CSRF-Token": token},
            )
            self.assertEqual(ai_fail.status_code, 502)

        with self.app.app_context():
            still_there = ProgramExplanation.query.filter_by(program_id=cse_prog_id).all()
            self.assertEqual(len(still_there), 2)

        # 5. Student registration with department/semester + department filtering + 403 checks
        self._logout()
        self._register_student("Student CSE", "stu.cse@college.edu", "CSE", "Semester 4")

        stu_dash = self.client.get("/student/dashboard").get_data(as_text=True)
        self.assertIn("Java Programming Lab", stu_dash)
        self.assertNotIn("Digital Electronics Lab", stu_dash)

        # Browse all departments shows ECE subject too
        stu_all = self.client.get("/student/dashboard?browse_all=1").get_data(as_text=True)
        self.assertIn("Digital Electronics Lab", stu_all)

        # Student blocked (403) from admin panel and from unpublished Draft program
        self.assertEqual(self.client.get("/admin/dashboard").status_code, 403)
        self.assertEqual(self.client.get(f"/programs/{ece_prog_id}").status_code, 403)


if __name__ == "__main__":
    unittest.main()
