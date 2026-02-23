import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.candidate import Candidate, CandidateProfile
from app.schemas.candidate import CandidateCreate, CandidateUpdate, CandidateResponse
from app.services import s3_service
from app.tasks.cv_processing import process_cv

router = APIRouter(prefix="/candidates", tags=["Candidates"])

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.get("/", response_model=list[CandidateResponse])
async def list_candidates(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, le=200),
    search: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = select(Candidate)
    if search:
        q = q.where(
            (Candidate.first_name.ilike(f"%{search}%"))
            | (Candidate.last_name.ilike(f"%{search}%"))
            | (Candidate.email.ilike(f"%{search}%"))
        )
    q = q.offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.post("/", response_model=CandidateResponse, status_code=201)
async def create_candidate(
    payload: CandidateCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    existing = await db.execute(select(Candidate).where(Candidate.email == payload.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Candidate with this email already exists")

    candidate = Candidate(**payload.model_dump())
    # Create empty profile slot
    profile = CandidateProfile(candidate_id=candidate.id)
    db.add(candidate)
    db.add(profile)
    await db.commit()
    await db.refresh(candidate)
    return candidate


@router.get("/{candidate_id}", response_model=CandidateResponse)
async def get_candidate(
    candidate_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Candidate).where(Candidate.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate


@router.patch("/{candidate_id}", response_model=CandidateResponse)
async def update_candidate(
    candidate_id: uuid.UUID,
    payload: CandidateUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Candidate).where(Candidate.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(candidate, field, value)
    await db.commit()
    await db.refresh(candidate)
    return candidate


@router.post("/{candidate_id}/upload-cv", response_model=CandidateResponse)
async def upload_cv(
    candidate_id: uuid.UUID,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Upload CV file, store to S3, and trigger async AI processing."""
    # Validate file
    ext = "." + (file.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type. Use: {', '.join(ALLOWED_EXTENSIONS)}")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 10 MB)")

    result = await db.execute(select(Candidate).where(Candidate.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    # Upload to S3
    s3_key = s3_service.upload_cv(file_bytes, file.filename or "cv", candidate_id)
    candidate.cv_filename = file.filename
    candidate.cv_s3_key = s3_key
    await db.commit()

    # Create profile if not exists
    profile_result = await db.execute(
        select(CandidateProfile).where(CandidateProfile.candidate_id == candidate_id)
    )
    profile = profile_result.scalar_one_or_none()
    if not profile:
        profile = CandidateProfile(candidate_id=candidate_id, processing_status="pending")
        db.add(profile)
        await db.commit()

    # Trigger async Celery task
    process_cv.delay(
        str(candidate_id),
        s3_key,
        file.filename or "cv",
        file_bytes.hex(),
    )

    await db.refresh(candidate)
    return candidate


@router.get("/{candidate_id}/cv-url")
async def get_cv_url(
    candidate_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Candidate).where(Candidate.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate or not candidate.cv_s3_key:
        raise HTTPException(status_code=404, detail="No CV found for this candidate")

    url = s3_service.generate_presigned_url(candidate.cv_s3_key)
    return {"url": url, "filename": candidate.cv_filename}


@router.delete("/{candidate_id}", status_code=204)
async def delete_candidate(
    candidate_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Candidate).where(Candidate.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    if candidate.cv_s3_key:
        s3_service.delete_cv(candidate.cv_s3_key)
    await db.delete(candidate)
    await db.commit()
