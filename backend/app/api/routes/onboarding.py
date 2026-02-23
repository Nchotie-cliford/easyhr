import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.onboarding import OnboardingChecklist, OnboardingTask, TaskCategory
from app.models.pipeline import Application, PipelineStageType

router = APIRouter(prefix="/onboarding", tags=["Onboarding"])


class ChecklistCreate(BaseModel):
    application_id: uuid.UUID
    start_date: str | None = None
    manager_id: uuid.UUID | None = None
    notes: str | None = None


class TaskCreate(BaseModel):
    title: str
    description: str | None = None
    category: TaskCategory = TaskCategory.OTHER
    due_date: str | None = None
    assigned_to_id: uuid.UUID | None = None
    sort_order: int = 0


class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    is_completed: bool | None = None
    due_date: str | None = None
    assigned_to_id: uuid.UUID | None = None


class ChecklistResponse(BaseModel):
    id: uuid.UUID
    application_id: uuid.UUID
    start_date: str | None
    manager_id: uuid.UUID | None
    notes: str | None
    progress: float
    tasks: list

    model_config = {"from_attributes": True}


DEFAULT_TASKS = [
    ("Send welcome email", "Send official welcome email with first day details", TaskCategory.PAPERWORK),
    ("IT equipment setup", "Prepare laptop, monitor, keyboard, mouse", TaskCategory.IT_SETUP),
    ("Create system accounts", "Create email, Slack, GitHub, JIRA accounts", TaskCategory.ACCESS),
    ("Access rights configuration", "Set up VPN, repo access, cloud access", TaskCategory.ACCESS),
    ("First day orientation", "Building tour, team introduction, culture briefing", TaskCategory.INTRODUCTION),
    ("HR paperwork", "Employment contract, tax forms, NDA", TaskCategory.PAPERWORK),
    ("Onboarding buddy assignment", "Assign a buddy for first 3 months", TaskCategory.INTRODUCTION),
    ("30-60-90 day plan", "Create and discuss 30-60-90 day goals", TaskCategory.TRAINING),
]


@router.post("/checklists", response_model=ChecklistResponse, status_code=201)
async def create_checklist(
    payload: ChecklistCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify application is hired
    result = await db.execute(select(Application).where(Application.id == payload.application_id))
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    checklist = OnboardingChecklist(
        application_id=payload.application_id,
        manager_id=payload.manager_id,
        notes=payload.notes,
    )
    db.add(checklist)
    await db.flush()  # Get ID before adding tasks

    # Add default tasks
    for i, (title, desc, category) in enumerate(DEFAULT_TASKS):
        task = OnboardingTask(
            checklist_id=checklist.id,
            title=title,
            description=desc,
            category=category,
            sort_order=i,
        )
        db.add(task)

    await db.commit()
    await db.refresh(checklist)
    return checklist


@router.get("/checklists/{checklist_id}", response_model=ChecklistResponse)
async def get_checklist(
    checklist_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(OnboardingChecklist).where(OnboardingChecklist.id == checklist_id))
    checklist = result.scalar_one_or_none()
    if not checklist:
        raise HTTPException(status_code=404, detail="Checklist not found")
    return checklist


@router.post("/checklists/{checklist_id}/tasks", status_code=201)
async def add_task(
    checklist_id: uuid.UUID,
    payload: TaskCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    task = OnboardingTask(checklist_id=checklist_id, **payload.model_dump())
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


@router.patch("/tasks/{task_id}")
async def update_task(
    task_id: uuid.UUID,
    payload: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(OnboardingTask).where(OnboardingTask.id == task_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(task, field, value)

    if payload.is_completed is True and not task.completed_at:
        task.completed_at = datetime.now(timezone.utc)
    elif payload.is_completed is False:
        task.completed_at = None

    await db.commit()
    await db.refresh(task)
    return task
