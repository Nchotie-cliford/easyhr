// ─── Auth ──────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "recruiter" | "hr_manager" | "viewer";
  is_active: boolean;
  avatar_url?: string;
  created_at: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

// ─── Jobs ──────────────────────────────────────────────────────────────────────
export type JobStatus = "draft" | "active" | "paused" | "closed";
export type JobType = "full_time" | "part_time" | "contract" | "internship" | "freelance";

export interface Job {
  id: string;
  title: string;
  department?: string;
  location?: string;
  remote_ok: boolean;
  job_type: JobType;
  description: string;
  requirements?: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency: string;
  required_skills: string[];
  status: JobStatus;
  created_by_id: string;
  application_count: number;
  created_at: string;
  updated_at: string;
}

// ─── Candidates ────────────────────────────────────────────────────────────────
export interface Skill {
  name: string;
  level: "expert" | "advanced" | "intermediate" | "beginner";
}

export interface WorkExperience {
  title: string;
  company: string;
  start_date: string;
  end_date?: string;
  current: boolean;
  description?: string;
}

export interface Education {
  degree: string;
  institution: string;
  year?: number;
}

export interface Language {
  lang: string;
  level: "native" | "fluent" | "professional" | "conversational" | "basic";
}

export interface CandidateProfile {
  id: string;
  summary?: string;
  years_of_experience?: number;
  current_title?: string;
  current_company?: string;
  education_level?: string;
  skills: Skill[];
  experience: WorkExperience[];
  education: Education[];
  languages: Language[];
  certifications: string[];
  hr_summary?: string;
  interview_questions: string[];
  strengths: string[];
  red_flags: string[];
  ai_model_used?: string;
  processed_at?: string;
  processing_status: "pending" | "processing" | "done" | "failed";
}

export interface Candidate {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  cv_filename?: string;
  cv_s3_key?: string;
  profile?: CandidateProfile;
  created_at: string;
}

// ─── Pipeline ──────────────────────────────────────────────────────────────────
export type PipelineStage =
  | "applied"
  | "cv_screening"
  | "phone_screen"
  | "technical_interview"
  | "hr_interview"
  | "offer"
  | "hired"
  | "rejected";

export type ApplicationStatus = "active" | "hired" | "rejected" | "withdrawn";

export interface Application {
  id: string;
  candidate_id: string;
  job_id: string;
  current_stage: PipelineStage;
  status: ApplicationStatus;
  ai_score?: number;
  score_breakdown: Record<string, number>;
  ai_recommendation?: "strong_yes" | "yes" | "maybe" | "no";
  cover_letter?: string;
  recruiter_notes?: string;
  rejection_reason?: string;
  applied_at: string;
  updated_at: string;
  candidate?: Candidate;
  job?: Job;
}

export interface PipelineSummary {
  stage: PipelineStage;
  count: number;
  applications: Application[];
}

// ─── Onboarding ────────────────────────────────────────────────────────────────
export type TaskCategory =
  | "it_setup"
  | "paperwork"
  | "training"
  | "introduction"
  | "access"
  | "other";

export interface OnboardingTask {
  id: string;
  checklist_id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  is_completed: boolean;
  due_date?: string;
  assigned_to_id?: string;
  completed_at?: string;
  sort_order: number;
}

export interface OnboardingChecklist {
  id: string;
  application_id: string;
  start_date?: string;
  manager_id?: string;
  notes?: string;
  progress: number;
  tasks: OnboardingTask[];
}

// ─── Stats ─────────────────────────────────────────────────────────────────────
export interface DashboardStats {
  total_jobs: number;
  active_jobs: number;
  total_candidates: number;
  applications_this_month: number;
  hired_this_month: number;
  avg_ai_score: number;
}
