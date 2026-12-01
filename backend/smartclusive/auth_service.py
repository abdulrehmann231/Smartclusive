import datetime
import secrets
from flask import request, g
from werkzeug.security import generate_password_hash, check_password_hash

from smartclusive import mailer
from smartclusive.config import Config
from smartclusive.models import db, Student, AuthToken, PasswordReset


def _hash(password: str) -> str:
    return generate_password_hash(password)


def _verify(password: str, hashed: str) -> bool:
    return check_password_hash(hashed, password)


def _new_token() -> str:
    return secrets.token_urlsafe(32)


def register_student(name: str, email: str, password: str) -> tuple:
    email = email.lower().strip()
    if Student.query.filter_by(email=email).first():
        return None, "email_taken"
    student = Student(name=name.strip(), email=email, password_hash=_hash(password))
    db.session.add(student)
    db.session.commit()
    token = AuthToken(token=_new_token(), student_id=student.id)
    db.session.add(token)
    db.session.commit()
    return {"token": token.token, "student": student.to_dict()}, None


def login_student(email: str, password: str) -> tuple:
    email = email.lower().strip()
    student = Student.query.filter_by(email=email).first()
    if student is None or not _verify(password, student.password_hash):
        return None, "invalid_credentials"
    token = AuthToken(token=_new_token(), student_id=student.id)
    db.session.add(token)
    db.session.commit()
    return {"token": token.token, "student": student.to_dict()}, None


RESET_COOLDOWN = datetime.timedelta(seconds=60)  # between two codes for one student
RESET_MAX_PER_HOUR = 5  # codes per student per hour, so nobody can flood an inbox
RESET_MAX_ATTEMPTS = 5  # wrong guesses before a code stops working
MIN_PASSWORD_LENGTH = 6


def _now() -> datetime.datetime:
    return datetime.datetime.utcnow()


def request_password_reset(email: str) -> None:
    """Email a 6-digit code if the account exists.

    The caller always gets the same reply, so nobody can learn which emails are registered.
    """
    student = Student.query.filter_by(email=email.lower().strip()).first()
    if student is None:
        return
    now = _now()
    PasswordReset.query.filter(
        PasswordReset.student_id == student.id,
        PasswordReset.created_at < now - datetime.timedelta(days=1),
    ).delete(synchronize_session=False)
    recent = (PasswordReset.query.filter(
        PasswordReset.student_id == student.id,
        PasswordReset.created_at >= now - datetime.timedelta(hours=1),
    ).order_by(PasswordReset.created_at.desc()).all())
    if len(recent) >= RESET_MAX_PER_HOUR or (recent and now - recent[0].created_at < RESET_COOLDOWN):
        db.session.commit()
        return

    # Only the newest code works.
    PasswordReset.query.filter_by(student_id=student.id, used=False).update({"used": True})
    code = f"{secrets.randbelow(10 ** 6):06d}"
    minutes = Config.RESET_CODE_MINUTES
    db.session.add(PasswordReset(student_id=student.id, code_hash=_hash(code), created_at=now,
                                 expires_at=now + datetime.timedelta(minutes=minutes)))
    db.session.commit()
    mailer.send_reset_code(student.email, student.name, code, minutes)


def _check_code(email: str, code: str) -> tuple:
    """(student, reset) when the code is the newest unused one and still valid, else (None, None).

    A wrong guess counts towards RESET_MAX_ATTEMPTS.
    """
    student = Student.query.filter_by(email=email.lower().strip()).first()
    if student is None:
        return None, None
    reset = (PasswordReset.query.filter_by(student_id=student.id, used=False)
             .order_by(PasswordReset.created_at.desc()).first())
    if reset is None or reset.expires_at < _now() or reset.attempts >= RESET_MAX_ATTEMPTS:
        return None, None
    if not _verify(str(code).strip(), reset.code_hash):
        reset.attempts += 1
        db.session.commit()
        return None, None
    return student, reset


def verify_reset_code(email: str, code: str) -> bool:
    """Check the code before the learner types a new password. The code stays usable."""
    student, _ = _check_code(email, code)
    return student is not None


def reset_password(email: str, code: str, password: str) -> tuple:
    """Set a new password with the emailed code, then sign out every other session."""
    if len(password) < MIN_PASSWORD_LENGTH:
        return None, "weak_password"
    student, reset = _check_code(email, code)
    if student is None:
        return None, "invalid_code"

    reset.used = True
    student.password_hash = _hash(password)
    # Drop every existing session so old logins cannot outlive the reset.
    AuthToken.query.filter_by(student_id=student.id).delete()
    token = AuthToken(token=_new_token(), student_id=student.id)
    db.session.add(token)
    db.session.commit()
    return {"token": token.token, "student": student.to_dict()}, None


def logout_student(token: str) -> None:
    if not token:
        return
    AuthToken.query.filter_by(token=token).delete()
    db.session.commit()


def student_from_token(token: str):
    if not token:
        return None
    auth = AuthToken.query.filter_by(token=token).first()
    if auth is None:
        return None
    return auth.student


def get_auth_token() -> str:
    header = request.headers.get("Authorization", "")
    if header.lower().startswith("bearer "):
        return header[7:].strip()
    return request.headers.get("X-Token", "") or request.args.get("token", "")


def require_student():
    student = student_from_token(get_auth_token())
    if student is None:
        return None, ("unauthorized", 401)
    return student, None


def load_student():
    """Optional before-request helper to set g.student when a token is present."""
    g.student = student_from_token(get_auth_token())
