import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.pipeline import Application, PipelineStage, PipelineStageType, ApplicationStatus
from app.schemas.pipeline import ApplicationCreate, ApplicationUpdate, ApplicationResponse, MoveStageRequest, PipelineSummary

router = APIRouter(prefix="/pipeline", tags=["Pipeline"])

PIPELINE_ORDER = [
    PipelineStageType.APPLIED,
    PipelineStageType.CV_SCREENING,
    PipelineStageType.PHONE_SCREEN,
    PipelineStageType.TECHNICAL_INTERVIEW,
    PipelineStageType.HR_INTERVIEW,
    PipelineStageType.OFFER,
    PipelineStageType.HIRED,
    PipelineStageType.REJECTED,
]


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
async def create_application(
    payload: ApplicationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app = Application(**payload.model_dump(), current_stage=PipelineStageType.APPLIED)
    db.add(app)

    # Log initial stage
    stage_entry = PipelineStage(
        application_id=app.id,
        stage=PipelineStageType.APPLIED,
        moved_by_id=current_user.id,
    )
    db.add(stage_entry)
    await db.commit()
    await db.refresh(app)
    return app


@router.get("/applications", response_model=list[ApplicationResponse])
async def list_applications(
    job_id: uuid.UUID | None = Query(None),
    stage: PipelineStageType | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = select(Application)
    if job_id:
        q = q.where(Application.job_id == job_id)
    if stage:
        q = q.where(Application.current_stage == stage)
    q = q.order_by(Application.applied_at.desc())
    result = await db.execute(q)
    return result.scalars().all()


@router.get("/board/{job_id}", response_model=list[PipelineSummary])
async def get_kanban_board(
    job_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Return all applications for a job grouped by pipeline stage (Kanban view)."""
    result = await db.execute(
        select(Application).where(Application.job_id == job_id)
    )
    applications = result.scalars().all()

    # Group by stage
    groups: dict[PipelineStageType, list] = {s: [] for s in PIPELINE_ORDER}
    for app in applications:
        groups[app.current_stage].append(app)

    return [
        PipelineSummary(stage=stage, count=len(apps), applications=apps)
        for stage, apps in groups.items()
    ]


@router.post("/applications/{app_id}/move", response_model=ApplicationResponse)
async def move_stage(
    app_id: uuid.UUID,
    payload: MoveStageRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Application).where(Application.id == app_id))
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    app.current_stage = payload.stage

    # Auto-update status for terminal stages
    if payload.stage == PipelineStageType.HIRED:
        app.status = ApplicationStatus.HIRED
    elif payload.stage == PipelineStageType.REJECTED:
        app.status = ApplicationStatus.REJECTED

    stage_entry = PipelineStage(
        application_id=app.id,
        stage=payload.stage,
        notes=payload.notes,
        moved_by_id=current_user.id,
    )
    db.add(stage_entry)
    await db.commit()
    await db.refresh(app)
    return app


@router.patch("/applications/{app_id}", response_model=ApplicationResponse)
async def update_application(
    app_id: uuid.UUID,
    payload: ApplicationUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Application).where(Application.id == app_id))
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(app, field, value)
    await db.commit()
    await db.refresh(app)
    return app
