"""Async email sending with Jinja2 templating."""
import aiosmtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from jinja2 import Environment, BaseLoader
from app.core.config import settings


_jinja_env = Environment(loader=BaseLoader())


def render_template(template_str: str, context: dict) -> str:
    tmpl = _jinja_env.from_string(template_str)
    return tmpl.render(**context)


async def send_email(
    to_email: str,
    subject: str,
    body: str,
    is_html: bool = True,
) -> None:
    message = MIMEMultipart("alternative")
    message["From"] = f"{settings.EMAIL_FROM_NAME} <{settings.EMAIL_FROM}>"
    message["To"] = to_email
    message["Subject"] = subject

    part = MIMEText(body, "html" if is_html else "plain", "utf-8")
    message.attach(part)

    await aiosmtplib.send(
        message,
        hostname=settings.SMTP_HOST,
        port=settings.SMTP_PORT,
        username=settings.SMTP_USER,
        password=settings.SMTP_PASSWORD,
        start_tls=True,
    )


async def send_invitation_email(
    to_email: str,
    candidate_name: str,
    job_title: str,
    interview_date: str,
    interview_link: str,
    custom_message: str = "",
) -> None:
    body = render_template(
        INVITATION_TEMPLATE,
        {
            "candidate_name": candidate_name,
            "job_title": job_title,
            "interview_date": interview_date,
            "interview_link": interview_link,
            "custom_message": custom_message,
        },
    )
    await send_email(to_email, f"Interview Invitation – {job_title}", body)


async def send_rejection_email(
    to_email: str,
    candidate_name: str,
    job_title: str,
    custom_message: str = "",
) -> None:
    body = render_template(
        REJECTION_TEMPLATE,
        {
            "candidate_name": candidate_name,
            "job_title": job_title,
            "custom_message": custom_message,
        },
    )
    await send_email(to_email, f"Application Update – {job_title}", body)


# ─── Default Templates ─────────────────────────────────────────────────────────

INVITATION_TEMPLATE = """
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
  <div style="background: #4f46e5; padding: 24px; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 22px;">EasyHR</h1>
  </div>
  <div style="padding: 32px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
    <p>Dear {{ candidate_name }},</p>
    <p>We are pleased to invite you to an interview for the position of <strong>{{ job_title }}</strong>.</p>
    {% if custom_message %}
    <p>{{ custom_message }}</p>
    {% endif %}
    <p><strong>Date & Time:</strong> {{ interview_date }}</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="{{ interview_link }}" style="background: #4f46e5; color: white; padding: 12px 28px; border-radius: 6px; text-decoration: none; font-weight: bold;">
        Confirm Interview
      </a>
    </div>
    <p>We look forward to speaking with you.</p>
    <p>Best regards,<br><strong>The EasyHR Team</strong></p>
  </div>
</body>
</html>
"""

REJECTION_TEMPLATE = """
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
  <div style="background: #4f46e5; padding: 24px; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 22px;">EasyHR</h1>
  </div>
  <div style="padding: 32px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
    <p>Dear {{ candidate_name }},</p>
    <p>Thank you for your application for the position of <strong>{{ job_title }}</strong> and for the time you invested in our process.</p>
    <p>After careful consideration, we have decided to move forward with other candidates whose qualifications more closely match our current needs.</p>
    {% if custom_message %}
    <p>{{ custom_message }}</p>
    {% endif %}
    <p>We wish you all the best in your job search.</p>
    <p>Best regards,<br><strong>The EasyHR Team</strong></p>
  </div>
</body>
</html>
"""
