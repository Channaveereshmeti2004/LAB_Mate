# LabMate — Multi-Faculty, Multi-Department & AI-Powered College Lab Platform

LabMate is a full-stack Python & Flask web application for colleges where multiple faculty members across departments manage their own laboratory subjects, generate structured line-by-line code explanations with Google Gemini AI, and publish interactive lab guides for students.

## Tech Stack

- **Backend**: Python 3.10+, Flask 3, SQLAlchemy ORM, Werkzeug password hashing, official Python Google GenAI SDK (`google-genai`)
- **Database**: SQLite (`instance/labmate.db`) with safe in-place migration script (`migrate_db.py`)
- **Frontend**: Jinja2, HTML5, CSS3, Bootstrap 5, Font Awesome, Prism.js, Vanilla JavaScript

## Key Capabilities

1. **Multi-Faculty Registration & Strict Ownership**: Unlimited faculty members register at `/register/faculty` with Department and Designation. Every subject stores `created_by`, and backend routes enforce strict ownership checks so faculty can only view, edit, delete, or annotate their own subjects and programs.
2. **Multi-Department Support**: Pre-seeded with CSE, CSE (Data Science), CSE (AI & ML), ISE, ECE, EEE, Mechanical Engineering, and Civil Engineering — plus a dynamic Department Manager (`/admin/departments`).
3. **Student Department & Semester Filtering**: Students select their Department and Semester during registration (`/register`), see their department's subjects by default on `/student/dashboard`, filter by semester, and can switch to browse other departments anytime.
4. **Gemini AI Program Explanation**: Faculty paste source code in the program editor and click **Generate AI Explanation** (or **Regenerate Explanation** with confirmation). The backend calls Gemini using `GEMINI_API_KEY` and returns validated structured JSON covering aim, problem statement, step-by-step algorithm, bounded line-by-line explanations, variables & functions, loops & conditions, execution walkthrough, sample input, expected output, time/space complexity reasoning, and 10 viva Q&As.

## Installation & Running Locally

```bash
cd labmate
python -m venv venv
# Windows: venv\Scripts\activate
source venv/bin/activate

pip install -r requirements.txt
```

Set your Gemini API key in your shell or `.env` file (never commit `.env`):

```bash
export GEMINI_API_KEY="your_api_key_here"
```

### Upgrading an Existing SQLite Database Safely

If you already have an existing `instance/labmate.db` from an earlier version, run the non-destructive migration script first (also runs automatically on startup):

```bash
python migrate_db.py
```

This adds the new columns (`users.designation`, `users.semester`, `subjects.created_by`, and AI explanation columns on `programs`) plus the `departments` table without deleting any existing users, subjects, programs, explanations, bookmarks, or student progress.

### Start the Application

```bash
python app.py
```

Open `http://127.0.0.1:5000` in your browser.

- **Faculty Registration**: `http://127.0.0.1:5000/register/faculty`
- **Student Registration**: `http://127.0.0.1:5000/register`
- **Login**: `http://127.0.0.1:5000/login`

## Running Verification Tests

```bash
python -m unittest discover -s tests -v
```

## Security Safeguards

- Server-side `GEMINI_API_KEY` only (never exposed to browser templates or JS)
- Per-faculty rate limiting on AI generation endpoints
- Strict JSON schema + line-range validation before saving AI output (never invents lines beyond source code length)
- Never executes faculty- or student-submitted source code on the server
- Werkzeug password hashing, per-session CSRF token validation, strict backend ownership checks (`403` on cross-faculty URL tampering), and strict draft protection for students

## Configure Gemini API key (local Windows / VS Code)

1. Copy `.env.example` to a new file named `.env` in this same `labmate` folder (the folder containing `app.py`).
2. Open `.env` and set `GEMINI_API_KEY=your_real_key` (do not include placeholder text).
3. Keep `.env` private; it is excluded by `.gitignore`. Never paste the key into frontend JavaScript or commit it to Git.
4. Install dependencies with `python -m pip install -r requirements.txt`.
5. Restart Flask after changing `.env`.

The application loads this project-local `.env` before importing `config.py`, so the key is available when Flask builds its configuration.

