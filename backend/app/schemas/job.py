import uuid
from datetime import datetime
from pydantic import BaseModel
from app.models.job import JobStatus, JobType


class JobBase(BaseModel):
    title: str
    department: str | None = None
    location: str | None = None
    remote_ok: bool = False
    job_type: JobType = JobType.FULL_TIME
    description: str
    requirements: str | None = None
    salary_min: int | None = None
    salary_max: int | None = None
    salary_currency: str = "EUR"
    required_skills: list[str] = []


class JobCreate(JobBase):
    pass


class JobUpdate(BaseModel):
    title: str | None = None
    department: str | None = None
    location: str | None = None
    remote_ok: bool | None = None
    job_type: JobType | None = None
    description: str | None = None
    requirements: str | None = None
    salary_min: int | None = None
    salary_max: int | None = None
    salary_currency: str | None = None
    required_skills: list[str] | None = None
    status: JobStatus | None = None


class JobResponse(JobBase):
    id: uuid.UUID
    status: JobStatus
    created_by_id: uuid.UUID
    application_count: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
