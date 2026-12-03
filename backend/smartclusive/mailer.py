"""Send password reset codes by email (Gmail SMTP with an app password)."""
import html
import smtplib
import ssl
import threading
from email.message import EmailMessage
from email.utils import formataddr

from smartclusive.config import Config


def mail_configured() -> bool:
    return bool(Config.MAIL_USER and Config.MAIL_APP_PASSWORD)


# Deaf Flag colors, matching frontend/src/theme.css.
BRAND = "#0072ad"  # turquoise, darkened for readable text
BRAND_DARK = "#172983"  # dark blue
TURQUOISE = "#009ee0"
YELLOW = "#f8e919"
BRAND_LIGHT = "#e8f7fd"
LINE = "#c8ebfa"
INK = "#13204f"
INK_SOFT = "#3e4a73"


def _reset_text(name: str, code: str, minutes: int) -> str:
    return (
        f"Halo {name},\n\n"
        f"Kode untuk mengatur ulang kata sandi Smartclusive kamu:\n\n    {code}\n\n"
        f"Kode ini berlaku {minutes} menit. Jangan berikan kode ini kepada siapa pun.\n"
        f"Jika kamu tidak memintanya, abaikan email ini. Kata sandimu tidak berubah.\n\n"
        f"---\n\n"
        f"Hi {name},\n\n"
        f"Your Smartclusive password reset code:\n\n    {code}\n\n"
        f"It expires in {minutes} minutes. Do not share this code with anyone.\n"
        f"If you did not ask for it, ignore this email. Your password stays the same.\n"
    )


def _reset_html(name: str, code: str, minutes: int) -> str:
    """Table layout with inline styles, which is what email apps (Gmail, Outlook) render reliably."""
    name = html.escape(name)
    return f"""<!doctype html>
<html><body style="margin:0;padding:0;background:{BRAND_LIGHT};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{BRAND_LIGHT};padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"
       style="max-width:480px;background:#ffffff;border-radius:20px;overflow:hidden;
              font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:{INK};">
  <tr><td style="background:{BRAND_DARK};border-bottom:6px solid {YELLOW};padding:22px 28px;text-align:center;">
    <div style="font-size:24px;font-weight:800;color:#ffffff;letter-spacing:.3px;">Smartclusive</div>
    <div style="font-size:13px;color:#c8ebfa;margin-top:4px;">Atur ulang kata sandi &middot; Password reset</div>
  </td></tr>
  <tr><td style="padding:28px 28px 8px;">
    <p style="margin:0 0 12px;font-size:17px;font-weight:700;">Halo {name} 👋</p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:{INK_SOFT};">
      Masukkan kode ini di halaman Smartclusive untuk membuat kata sandi baru.</p>
    <div style="background:{BRAND_LIGHT};border:2px dashed {TURQUOISE};border-radius:16px;padding:18px 8px;text-align:center;">
      <div style="font-size:36px;font-weight:800;letter-spacing:10px;padding-left:10px;color:{BRAND};
                  font-family:'SFMono-Regular',Consolas,'Courier New',monospace;">{code}</div>
    </div>
    <p style="margin:14px 0 0;font-size:14px;color:{INK_SOFT};text-align:center;">
      ⏱ Berlaku <b style="color:{INK};">{minutes} menit</b> &middot; Jangan berikan kepada siapa pun</p>
  </td></tr>
  <tr><td style="padding:20px 28px 0;">
    <p style="margin:0;font-size:14px;line-height:1.5;color:{INK_SOFT};">
      Tidak meminta kode ini? Abaikan saja email ini. Kata sandimu tidak berubah.</p>
  </td></tr>
  <tr><td style="padding:20px 28px 26px;">
    <hr style="border:none;border-top:1px solid {LINE};margin:0 0 16px;">
    <p style="margin:0;font-size:13px;line-height:1.5;color:{INK_SOFT};">
      <b>English:</b> Hi {name}, enter the code above in Smartclusive to set a new password.
      It expires in {minutes} minutes. Do not share it with anyone. If you did not ask for it,
      ignore this email and your password stays the same.</p>
  </td></tr>
</table>
<p style="margin:16px 0 0;font-size:12px;color:{INK_SOFT};font-family:Helvetica,Arial,sans-serif;">
  Smartclusive &middot; Belajar bahasa isyarat</p>
</td></tr></table>
</body></html>"""


def build_reset_message(to: str, name: str, code: str, minutes: int) -> EmailMessage:
    msg = EmailMessage()
    msg["Subject"] = f"{code} adalah kode Smartclusive kamu / is your Smartclusive code"
    msg["From"] = formataddr((Config.MAIL_FROM_NAME, Config.MAIL_USER))
    msg["To"] = to
    msg.set_content(_reset_text(name, code, minutes))
    msg.add_alternative(_reset_html(name, code, minutes), subtype="html")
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
