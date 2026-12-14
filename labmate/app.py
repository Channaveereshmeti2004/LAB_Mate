import hmac
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

# Load the project-local .env BEFORE importing Config. Config reads environment
# variables when the class is defined, so the order here is important.
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(dotenv_path=BASE_DIR / ".env")

from flask import Flask, abort, g, jsonify, render_template, request, session

from config import Config
from migrate_db import run_sqlalchemy_migrations
from models import Department, Notification, SEMESTER_OPTIONS, Subject, User, db
from routes.admin import admin_bp
from routes.auth import auth_bp
from routes.programs import programs_bp
from routes.student import student_bp
from seed import seed_database


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    # Ensure instance and upload directories exist
    Path(app.instance_path).mkdir(parents=True, exist_ok=True)
    Path(app.config["PDF_UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)
    Path(app.config["IMAGE_UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)

    db.init_app(app)

    def get_csrf_token() -> str:
        token = session.get("_csrf_token")
        if not token:
            token = secrets.token_urlsafe(32)
            session["_csrf_token"] = token
        return token

    @app.before_request
    def load_logged_in_user_and_verify_csrf():
        user_id = session.get("user_id")
        g.current_user = db.session.get(User, user_id) if user_id else None

        if request.method in ("POST", "PUT", "PATCH", "DELETE"):
            expected = session.get("_csrf_token")
            submitted = (
                request.form.get("csrf_token")
                or request.headers.get("X-CSRF-Token")
                or (request.get_json(silent=True) or {}).get("csrf_token")
            )
            if not expected or not submitted or not hmac.compare_digest(str(expected), str(submitted)):
                if request.is_json or request.headers.get("Accept", "").startswith("application/json"):
                    return jsonify({"error": "Invalid or missing CSRF token. Reload the page and retry."}), 400
                abort(400, description="Invalid or missing CSRF token. Please reload the page and try again.")

    @app.context_processor
    def inject_globals():
        recent_notifications = Notification.query.order_by(Notification.created_at.desc()).limit(6).all()
        departments = Department.query.order_by(Department.name.asc()).all()
        return {
            "current_user": getattr(g, "current_user", None),
            "csrf_token": get_csrf_token,
            "recent_notifications": recent_notifications,
            "all_departments": departments,
            "semester_options": SEMESTER_OPTIONS,
        }

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(programs_bp)

    @app.route("/")
    def index():
        subjects = Subject.query.filter_by(status="Active").order_by(Subject.created_at.desc()).all()
        return render_template("index.html", subjects=subjects)

    @app.errorhandler(400)
    def bad_request(error):
        return render_template("error.html", code=400, title="Bad Request", message=str(error.description)), 400

    @app.errorhandler(403)
    def forbidden(error):
        return render_template("error.html", code=403, title="Access Denied", message=str(error.description)), 403

    @app.errorhandler(404)
    def not_found(error):
        return render_template("error.html", code=404, title="Not Found", message="The requested resource could not be found."), 404

    with app.app_context():
        run_sqlalchemy_migrations()
        seed_database()

    return app


if __name__ == "__main__":
    app = create_app()
    host = os.environ.get("FLASK_HOST", "127.0.0.1")
    port = int(os.environ.get("FLASK_PORT", "5000"))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host=host, port=port, debug=debug)
