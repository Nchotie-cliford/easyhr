import uuid
from datetime import datetime
from pydantic import BaseModel, EmailStr


class CandidateProfileResponse(BaseModel):
    id: uuid.UUID
    summary: str | None
    years_of_experience: float | None
    current_title: str | None
    current_company: str | None
    education_level: str | None
    skills: list
    experience: list
    education: list
    languages: list
    certifications: list
    hr_summary: str | None
    interview_questions: list
    strengths: list
    red_flags: list
    ai_model_used: str | None
    processed_at: datetime | None
    processing_status: str

    model_config = {"from_attributes": True}


class CandidateBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: str | None = None
    linkedin_url: str | None = None
    github_url: str | None = None
    portfolio_url: str | None = None


class CandidateCreate(CandidateBase):
    pass


class CandidateUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    phone: str | None = None
    linkedin_url: str | None = None
    github_url: str | None = None
    portfolio_url: str | None = None


class CandidateResponse(CandidateBase):
    id: uuid.UUID
    cv_filename: str | None
    cv_s3_key: str | None
    profile: CandidateProfileResponse | None
    created_at: datetime

    model_config = {"from_attributes": True}
