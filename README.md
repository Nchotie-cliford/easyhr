# EasyHR – AI Recruiting & Onboarding Automation

> An end-to-end HR automation platform that handles everything from CV ingestion to employee onboarding — powered by GPT-4o and Gemini.

---

## What It Does

EasyHR replaces manual HR busywork with an automated recruiting pipeline. Recruiters upload CVs, and the system extracts skills, scores candidates against job requirements, generates interview questions, and tracks every applicant through a visual Kanban ATS — all the way to onboarding.

### Core Features

| Feature | Description |
|---|---|
| **CV Import & Parsing** | Upload PDF, DOCX, or TXT résumés. Text is extracted and stored. |
| **AI Skill Extraction** | GPT-4o (Gemini fallback) parses the CV into structured JSON: skills, experience, education, languages, certifications. |
| **Candidate Scoring** | Each candidate is scored 0–100 per job with a breakdown by skills, experience, and education match. AI gives a recommendation: `strong_yes / yes / maybe / no`. |
| **HR Summary Generation** | Auto-generates a 3–4 sentence internal HR summary, 5 tailored interview questions, key strengths, and any red flags. |
| **ATS Kanban Pipeline** | Drag-and-drop board with 8 stages: Applied → CV Screening → Phone Screen → Technical Interview → HR Interview → Offer → Hired / Rejected. |
| **Email Templates** | Jinja2-rendered invitation and rejection emails, personalizable with AI. Sent asynchronously via Celery. |
| **Onboarding Checklists** | When a candidate is hired, a structured onboarding checklist is generated automatically with tasks grouped by category (IT Setup, Paperwork, Access, Training, Introduction). |
| **Dashboard & Analytics** | KPI cards, pipeline bar chart (Recharts), average AI score, and recent application feed. |

---

## Tech Stack

### Backend
- **FastAPI** – async REST API with OpenAPI docs
- **PostgreSQL** – primary database (JSONB for AI-extracted fields)
- **SQLAlchemy 2.0** – async ORM with Alembic migrations
- **Celery + Redis** – async task queue for CV processing and email sending
- **AWS S3** – CV file storage with pre-signed URL access
- **OpenAI GPT-4o** – primary LLM for CV analysis and content generation
- **Google Gemini** – fallback LLM when OpenAI is unavailable
- **pdfplumber / python-docx** – CV text extraction
- **aiosmtplib + Jinja2** – async email with HTML templating
- **Passlib + python-jose** – bcrypt password hashing + JWT authentication

### Frontend
- **Next.js 15** (App Router) – React framework with SSR
- **TypeScript** – fully typed throughout
- **Tailwind CSS** – utility-first styling
- **TanStack Query** – server state management and caching
- **@hello-pangea/dnd** – drag-and-drop Kanban board
- **React Hook Form + Zod** – form validation
- **Recharts** – dashboard analytics charts
- **react-dropzone** – CV file upload UI
- **Sonner** – toast notifications
- **Axios** – HTTP client with JWT interceptors

### Infrastructure
- **Docker + Docker Compose** – fully containerized (6 services)
- **Nginx** – reverse proxy routing `/api/*` → FastAPI, `/*` → Next.js

---

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌───────────────┐
│  Next.js UI │────▶│  Nginx Proxy │────▶│  FastAPI App  │
└─────────────┘     └──────────────┘     └───────┬───────┘
                                                  │
                              ┌───────────────────┼───────────────────┐
                              ▼                   ▼                   ▼
                        ┌──────────┐       ┌──────────┐       ┌──────────┐
                        │PostgreSQL│       │  Redis   │       │  AWS S3  │
                        └──────────┘       └────┬─────┘       └──────────┘
                                               │
                                    ┌──────────┴──────────┐
                                    ▼                     ▼
                             ┌────────────┐       ┌────────────┐
                             │   Celery   │       │  Celery    │
                             │   Worker   │       │   Beat     │
                             └─────┬──────┘       └────────────┘
                                   │
                    ┌──────────────┼──────────────┐
                    ▼              ▼              ▼
              ┌──────────┐  ┌──────────┐  ┌──────────┐
              │  OpenAI  │  │  Gemini  │  │   SMTP   │
              │  GPT-4o  │  │  (fallb) │  │  Email   │
              └──────────┘  └──────────┘  └──────────┘
```

### AI Processing Pipeline

```
CV Upload
    │
    ▼
S3 Storage ──────────────────────────────────────────┐
    │                                                 │
    ▼                                                 │
Celery Task                                           │
    │                                                 │
    ├─ 1. Extract text (pdfplumber / python-docx)     │
    │                                                 │
    ├─ 2. AI: Structured extraction                   │
    │       skills, experience, education,            │
    │       languages, certifications                 │
    │                                                 │
    ├─ 3. AI: HR content generation                   │
    │       summary, interview questions,             │
    │       strengths, red flags                      │
    │                                                 │
    └─ 4. AI: Score per job (0–100)                   │
            skills match, experience match,           │
            recommendation                           ◀┘
                │
                ▼
         PostgreSQL (JSONB)
                │
                ▼
         Next.js UI updates
```

---

## Project Structure

```
EasyHR/
├── docker-compose.yml
├── .env.example
├── nginx/
│   └── nginx.conf
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic/                  # DB migrations
│   └── app/
│       ├── main.py               # FastAPI entrypoint
│       ├── core/                 # config, database, JWT security
│       ├── models/               # SQLAlchemy ORM models
│       ├── schemas/              # Pydantic v2 schemas
│       ├── api/routes/           # REST API endpoints
│       ├── services/             # AI, S3, email, CV parsing
│       └── tasks/                # Celery async workers
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── app/
        │   ├── (auth)/login/
        │   └── (dashboard)/
        │       ├── dashboard/
        │       ├── candidates/
        │       ├── jobs/
        │       ├── pipeline/
        │       └── onboarding/
        ├── components/
        │   ├── ai/               # AIInsights panel
        │   ├── candidates/       # Card, CVUpload, CreateModal
        │   ├── jobs/             # CreateJobModal
        │   ├── layout/           # Sidebar, Header
        │   ├── onboarding/       # ChecklistView
        │   └── pipeline/         # KanbanBoard
        ├── lib/                  # api.ts, auth.ts, utils.ts
        └── types/                # TypeScript types
```

---

## Getting Started

### Prerequisites
- Docker & Docker Compose
- An OpenAI API key (or Gemini API key)
- AWS S3 bucket (optional for local dev — CV upload will skip S3)
- SMTP credentials for email sending (optional)

### 1. Clone & configure

```bash
git clone https://github.com/your-username/easyhr.git
cd easyhr
cp .env.example .env
```

Edit `.env` and fill in at minimum:

```env
SECRET_KEY=your-random-32-char-secret
OPENAI_API_KEY=sk-...
# Optional but recommended:
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
S3_BUCKET_NAME=easyhr-cvs
SMTP_USER=your@gmail.com
SMTP_PASSWORD=your-app-password
```

### 2. Start all services

```bash
docker-compose up --build
```

This starts: PostgreSQL, Redis, FastAPI, Celery Worker, Celery Beat, Next.js, Nginx.

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |
| Flower (Celery monitor) | http://localhost:5555 |

### 3. Create your first user

```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@easyhr.com","full_name":"Admin","password":"secret123","role":"admin"}'
```

Or use the Swagger UI at `/docs`.

### 4. Run database migrations (optional — auto-runs on startup)

```bash
docker-compose exec backend alembic upgrade head
```

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register a new user |
| `POST` | `/auth/login` | Login, receive JWT |
| `GET` | `/jobs/` | List all job postings |
| `POST` | `/jobs/` | Create a job posting |
| `GET` | `/candidates/` | List candidates (with search) |
| `POST` | `/candidates/` | Create a candidate |
| `POST` | `/candidates/{id}/upload-cv` | Upload CV → triggers AI pipeline |
| `GET` | `/candidates/{id}/cv-url` | Get pre-signed S3 URL |
| `GET` | `/pipeline/board/{job_id}` | Kanban board grouped by stage |
| `POST` | `/pipeline/applications/{id}/move` | Move candidate to new stage |
| `POST` | `/onboarding/checklists` | Create onboarding checklist |
| `PATCH` | `/onboarding/tasks/{id}` | Toggle task completion |
| `POST` | `/ai/score` | On-demand candidate scoring |
| `POST` | `/ai/generate-email` | AI-personalized email generation |
| `POST` | `/ai/reprocess-cv` | Re-trigger AI CV analysis |

Full interactive documentation: `http://localhost:8000/docs`

---

## Environment Variables

| Variable | Description | Required |
|---|---|---|
| `SECRET_KEY` | JWT signing secret (32+ chars) | Yes |
| `DATABASE_URL` | PostgreSQL async URL | Yes |
| `REDIS_URL` | Redis connection URL | Yes |
| `OPENAI_API_KEY` | OpenAI API key (GPT-4o) | Yes* |
| `GEMINI_API_KEY` | Google Gemini API key (fallback) | Yes* |
| `AWS_ACCESS_KEY_ID` | AWS credentials for S3 | Optional |
| `AWS_SECRET_ACCESS_KEY` | AWS credentials for S3 | Optional |
| `S3_BUCKET_NAME` | S3 bucket name for CV storage | Optional |
| `SMTP_HOST` | SMTP server hostname | Optional |
| `SMTP_USER` | SMTP username/email | Optional |
| `SMTP_PASSWORD` | SMTP password | Optional |

*At least one AI provider key is required for CV analysis features.

---

## User Roles

| Role | Access |
|---|---|
| `admin` | Full access — users, jobs, candidates, settings |
| `hr_manager` | Jobs, candidates, pipeline, onboarding |
| `recruiter` | Candidates, pipeline |
| `viewer` | Read-only access |

---

## License

MIT — free to use, modify, and distribute.
