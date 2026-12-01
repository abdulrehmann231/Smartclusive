"""Send password reset codes by email (Gmail SMTP with an app password)."""
import smtplib
import ssl
import threading
from email.message import EmailMessage
from email.utils import formataddr

from smartclusive.config import Config


def mail_configured() -> bool:
    return bool(Config.MAIL_USER and Config.MAIL_APP_PASSWORD)


def build_reset_message(to: str, name: str, code: str, minutes: int) -> EmailMessage:
    msg = EmailMessage()
    msg["Subject"] = f"Kode Smartclusive: {code} / Your Smartclusive code"
    msg["From"] = formataddr((Config.MAIL_FROM_NAME, Config.MAIL_USER))
    msg["To"] = to
    msg.set_content(
        f"Halo {name},\n\n"
        f"Kode untuk mengatur ulang kata sandi Smartclusive kamu: {code}\n"
        f"Kode ini berlaku {minutes} menit. Jika kamu tidak memintanya, abaikan email ini.\n\n"
        f"---\n\n"
        f"Hi {name},\n\n"
        f"Your Smartclusive password reset code is: {code}\n"
        f"It expires in {minutes} minutes. If you did not ask for it, ignore this email.\n"
    )
    return msg


def send_message(msg: EmailMessage) -> None:
    context = ssl.create_default_context()
    with smtplib.SMTP_SSL(Config.MAIL_SMTP_HOST, Config.MAIL_SMTP_PORT, context=context, timeout=20) as smtp:
        smtp.login(Config.MAIL_USER, Config.MAIL_APP_PASSWORD)
        smtp.send_message(msg)


def _send_logged(msg: EmailMessage) -> None:
    try:
        send_message(msg)
        print(f"[mail] reset code sent to {msg['To']}")
    except Exception as exc:  # never crash the worker; the learner can ask again
        print(f"[mail] sending to {msg['To']} failed: {exc!r}")


def send_reset_code(to: str, name: str, code: str, minutes: int) -> None:
    """Send in the background, so the reply takes as long whether or not the email exists."""
    msg = build_reset_message(to, name, code, minutes)
    threading.Thread(target=_send_logged, args=(msg,), daemon=True).start()
