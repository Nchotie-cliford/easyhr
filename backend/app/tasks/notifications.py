"""Celery tasks for sending notification emails."""
import asyncio
from app.tasks.celery_app import celery_app


@celery_app.task(name="tasks.send_invitation_email")
def send_invitation_email_task(
    to_email: str,
    candidate_name: str,
    job_title: str,
    interview_date: str,
    interview_link: str,
    custom_message: str = "",
):
    from app.services.email_service import send_invitation_email
    asyncio.run(send_invitation_email(
        to_email, candidate_name, job_title, interview_date, interview_link, custom_message
    ))


@celery_app.task(name="tasks.send_rejection_email")
def send_rejection_email_task(
    to_email: str,
    candidate_name: str,
    job_title: str,
    custom_message: str = "",
):
    from app.services.email_service import send_rejection_email
    asyncio.run(send_rejection_email(to_email, candidate_name, job_title, custom_message))
