"""
Celery tasks for async CV processing pipeline:
1. Extract text from CV file (PDF/DOCX)
2. Run AI extraction (skills, experience, etc.)
3. Generate HR content (summary, interview questions)
4. Score candidate against all open jobs
"""
import asyncio
import uuid
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.tasks.celery_app import celery_app
from app.core.config import settings
from app.services.cv_parser import extract_cv_text
from app.services import ai_service


def _get_sync_session():
    """Get a synchronous SQLAlchemy session for Celery tasks."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    engine = create_engine(settings.DATABASE_URL_SYNC)
    Session = sessionmaker(engine)
    return Session()


@celery_app.task(bind=True, max_retries=3, name="tasks.process_cv")
def process_cv(self, candidate_id: str, s3_key: str, filename: str, file_bytes_hex: str):
    """
    Full CV processing pipeline:
      - Parse text → AI extract profile → AI generate HR content → update DB
    """
    from app.models.candidate import Candidate, CandidateProfile

    db: Session = _get_sync_session()
    try:
        # 1. Update status to processing
        candidate = db.get(Candidate, uuid.UUID(candidate_id))
        if not candidate:
            return {"error": "Candidate not found"}

        profile = db.query(CandidateProfile).filter_by(candidate_id=candidate.id).first()
        if not profile:
            profile = CandidateProfile(candidate_id=candidate.id)
            db.add(profile)

        profile.processing_status = "processing"
        db.commit()

        # 2. Parse CV text
        file_bytes = bytes.fromhex(file_bytes_hex)
        cv_text = extract_cv_text(file_bytes, filename)
        candidate.cv_raw_text = cv_text
        db.commit()

        # 3. AI: Extract structured profile
        extracted = asyncio.run(ai_service.extract_profile_from_cv(cv_text))

        profile.summary = extracted.get("summary")
        profile.current_title = extracted.get("current_title")
        profile.current_company = extracted.get("current_company")
        profile.years_of_experience = extracted.get("years_of_experience")
        profile.education_level = extracted.get("education_level")
        profile.skills = extracted.get("skills", [])
        profile.experience = extracted.get("experience", [])
        profile.education = extracted.get("education", [])
        profile.languages = extracted.get("languages", [])
        profile.certifications = extracted.get("certifications", [])
        profile.ai_model_used = settings.OPENAI_MODEL
        db.commit()

        # 4. AI: Generate HR content
        hr_content = asyncio.run(ai_service.generate_hr_content(extracted))
        profile.hr_summary = hr_content.get("hr_summary")
        profile.interview_questions = hr_content.get("interview_questions", [])
        profile.strengths = hr_content.get("strengths", [])
        profile.red_flags = hr_content.get("red_flags", [])
        profile.processing_status = "done"
        profile.processed_at = datetime.now(timezone.utc)
        db.commit()

        # 5. Score against open applications
        _score_candidate_applications.delay(candidate_id)

        return {"status": "done", "candidate_id": candidate_id}

    except Exception as exc:
        profile.processing_status = "failed"
        db.commit()
        raise self.retry(exc=exc, countdown=30)
    finally:
        db.close()


@celery_app.task(name="tasks.score_candidate_applications")
def _score_candidate_applications(candidate_id: str):
    """Score all active applications for a candidate against their job descriptions."""
    from app.models.candidate import Candidate, CandidateProfile
    from app.models.pipeline import Application

    db = _get_sync_session()
    try:
        candidate = db.get(Candidate, uuid.UUID(candidate_id))
        if not candidate or not candidate.profile:
            return

        profile_data = {
            "summary": candidate.profile.summary,
            "skills": candidate.profile.skills,
            "experience": candidate.profile.experience,
            "education": candidate.profile.education,
            "years_of_experience": candidate.profile.years_of_experience,
        }

        applications = (
            db.query(Application)
            .filter_by(candidate_id=candidate.id)
            .all()
        )

        for app in applications:
            if not app.job:
                continue
            job_desc = f"{app.job.title}\n{app.job.description}\nRequired skills: {', '.join(app.job.required_skills)}"
            result = asyncio.run(ai_service.score_candidate(profile_data, job_desc))
            app.ai_score = result.get("total_score")
            app.score_breakdown = result.get("breakdown", {})
            app.ai_recommendation = result.get("recommendation")

        db.commit()
    finally:
        db.close()
