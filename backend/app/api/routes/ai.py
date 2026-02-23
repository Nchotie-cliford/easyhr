"""
AI-specific endpoints:
- Re-trigger CV processing
- Generate email from template
- Score a candidate against a job on demand
"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.candidate import Candidate, CandidateProfile
from app.models.job import Job
from app.services import ai_service

router = APIRouter(prefix="/ai", tags=["AI"])


class ScoreRequest(BaseModel):
    candidate_id: uuid.UUID
    job_id: uuid.UUID


class EmailGenerateRequest(BaseModel):
    template: str
    context: dict


class RegenerateRequest(BaseModel):
    candidate_id: uuid.UUID


@router.post("/score")
async def score_candidate(
    payload: ScoreRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """On-demand AI scoring of a candidate against a job."""
    cand_result = await db.execute(select(Candidate).where(Candidate.id == payload.candidate_id))
    candidate = cand_result.scalar_one_or_none()
    if not candidate or not candidate.profile:
        raise HTTPException(status_code=404, detail="Candidate or profile not found")

    job_result = await db.execute(select(Job).where(Job.id == payload.job_id))
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    profile_data = {
        "summary": candidate.profile.summary,
        "skills": candidate.profile.skills,
        "experience": candidate.profile.experience,
        "education": candidate.profile.education,
        "years_of_experience": candidate.profile.years_of_experience,
    }
    job_desc = f"{job.title}\n{job.description}\nRequired: {', '.join(job.required_skills)}"

    result = await ai_service.score_candidate(profile_data, job_desc)
    return result


@router.post("/generate-email")
async def generate_email(
    payload: EmailGenerateRequest,
    _: User = Depends(get_current_user),
):
    """Use AI to personalize an email template."""
    personalized = await ai_service.generate_email_from_template(payload.template, payload.context)
    return {"body": personalized}


@router.post("/reprocess-cv")
async def reprocess_cv(
    payload: RegenerateRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Re-trigger AI processing for a candidate's existing CV."""
    from app.tasks.cv_processing import process_cv
    from app.services.s3_service import generate_presigned_url
    import httpx

    result = await db.execute(select(Candidate).where(Candidate.id == payload.candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate or not candidate.cv_s3_key:
        raise HTTPException(status_code=404, detail="Candidate or CV not found")

    # Download CV from S3
    url = generate_presigned_url(candidate.cv_s3_key)
    async with httpx.AsyncClient() as client:
        resp = await client.get(url)
    file_bytes = resp.content

    process_cv.delay(
        str(candidate.id),
        candidate.cv_s3_key,
        candidate.cv_filename or "cv.pdf",
        file_bytes.hex(),
    )
    return {"status": "queued", "candidate_id": str(candidate.id)}
