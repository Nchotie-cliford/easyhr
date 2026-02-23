import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Text, DateTime, ForeignKey, Float, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB
from app.core.database import Base


class Candidate(Base):
    __tablename__ = "candidates"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    linkedin_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    github_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    portfolio_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # CV storage
    cv_filename: Mapped[str | None] = mapped_column(String(500), nullable=True)
    cv_s3_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    cv_raw_text: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    profile: Mapped["CandidateProfile | None"] = relationship("CandidateProfile", back_populates="candidate", uselist=False, lazy="selectin")
    applications: Mapped[list["Application"]] = relationship("Application", back_populates="candidate", lazy="selectin")

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"


class CandidateProfile(Base):
    """AI-extracted structured profile from CV."""
    __tablename__ = "candidate_profiles"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("candidates.id", ondelete="CASCADE"), unique=True, nullable=False)

    # AI-extracted fields
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    years_of_experience: Mapped[float | None] = mapped_column(Float, nullable=True)
    current_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    current_company: Mapped[str | None] = mapped_column(String(255), nullable=True)
    education_level: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Structured JSON fields (AI-extracted)
    skills: Mapped[list] = mapped_column(JSONB, default=list)           # [{"name": "Python", "level": "expert"}]
    experience: Mapped[list] = mapped_column(JSONB, default=list)       # work history
    education: Mapped[list] = mapped_column(JSONB, default=list)        # education history
    languages: Mapped[list] = mapped_column(JSONB, default=list)        # [{"lang": "German", "level": "native"}]
    certifications: Mapped[list] = mapped_column(JSONB, default=list)

    # AI-generated content
    hr_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    interview_questions: Mapped[list] = mapped_column(JSONB, default=list)
    strengths: Mapped[list] = mapped_column(JSONB, default=list)
    red_flags: Mapped[list] = mapped_column(JSONB, default=list)

    # Processing metadata
    ai_model_used: Mapped[str | None] = mapped_column(String(100), nullable=True)
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    processing_status: Mapped[str] = mapped_column(String(50), default="pending")  # pending | processing | done | failed

    candidate: Mapped["Candidate"] = relationship("Candidate", back_populates="profile")
