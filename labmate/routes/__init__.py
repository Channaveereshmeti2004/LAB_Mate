from functools import wraps
from pathlib import Path
import uuid

from flask import abort, current_app, flash, g, redirect, request, url_for
from werkzeug.utils import secure_filename


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if g.current_user is None:
            flash("Please sign in to continue.", "warning")
            return redirect(url_for("auth.login", next=request.path))
        return view(*args, **kwargs)
    return wrapped


def faculty_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if g.current_user is None:
            flash("Please sign in with a faculty account.", "warning")
            return redirect(url_for("auth.login", next=request.path))
        if not g.current_user.is_faculty:
            abort(403, description="Faculty privileges are required to access this area.")
        return view(*args, **kwargs)
    return wrapped


def _matches_magic_bytes(header: bytes, kind: str) -> bool:
    if kind == "pdf":
        return header.startswith(b"%PDF-")
    if kind == "image":
        if header.startswith(b"\x89PNG\r\n\x1a\n"):
            return True
        if header.startswith(b"\xff\xd8\xff"):
            return True
        if header.startswith(b"RIFF") and b"WEBP" in header[:16]:
            return True
    return False


def save_validated_upload(file_storage, kind: str) -> str | None:
    """Validate extension, magic header, and save upload inside confined directory."""
    if not file_storage or not file_storage.filename:
        return None

    original_name = secure_filename(file_storage.filename)
    if "." not in original_name:
        raise ValueError("Uploaded file must have a valid extension.")

    ext = original_name.rsplit(".", 1)[1].lower()
    if kind == "pdf":
        allowed = current_app.config["ALLOWED_PDF_EXTENSIONS"]
        target_dir = Path(current_app.config["PDF_UPLOAD_FOLDER"]).resolve()
    elif kind == "image":
        allowed = current_app.config["ALLOWED_IMAGE_EXTENSIONS"]
        target_dir = Path(current_app.config["IMAGE_UPLOAD_FOLDER"]).resolve()
    else:
        raise ValueError("Unsupported upload category.")

    if ext not in allowed:
        raise ValueError(f"Unsupported file type '.{ext}'. Allowed: {', '.join(sorted(allowed))}.")

    header = file_storage.stream.read(16)
    file_storage.stream.seek(0)
    if not _matches_magic_bytes(header, kind):
        raise ValueError(f"Uploaded file content does not match a valid {kind.upper()} file.")

    unique_name = f"{uuid.uuid4().hex}_{original_name}"
    destination = (target_dir / unique_name).resolve()
    if not str(destination).startswith(str(target_dir) + "/"):
        raise ValueError("Invalid upload path.")

    target_dir.mkdir(parents=True, exist_ok=True)
    file_storage.save(destination)
    return unique_name
