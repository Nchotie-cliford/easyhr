import uuid
from datetime import datetime
from pydantic import BaseModel
from app.models.pipeline import PipelineStageType, ApplicationStatus
from app.schemas.candidate import CandidateResponse
from app.schemas.job import JobResponse


class ApplicationCreate(BaseModel):
    candidate_id: uuid.UUID
    job_id: uuid.UUID
    cover_letter: str | None = None


class ApplicationUpdate(BaseModel):
    current_stage: PipelineStageType | None = None
    status: ApplicationStatus | None = None
    recruiter_notes: str | None = None
    rejection_reason: str | None = None


class MoveStageRequest(BaseModel):
    stage: PipelineStageType
    notes: str | None = None


class ApplicationResponse(BaseModel):
    id: uuid.UUID
    candidate_id: uuid.UUID
    job_id: uuid.UUID
    current_stage: PipelineStageType
    status: ApplicationStatus
    ai_score: float | None
    score_breakdown: dict
    ai_recommendation: str | None
    cover_letter: str | None
    recruiter_notes: str | None
    rejection_reason: str | None
    applied_at: datetime
    updated_at: datetime
    candidate: CandidateResponse | None = None
    job: JobResponse | None = None

    model_config = {"from_attributes": True}


class PipelineSummary(BaseModel):
    stage: PipelineStageType
    count: int
    applications: list[ApplicationResponse]
