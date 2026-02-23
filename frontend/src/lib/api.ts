import axios from "axios";
import Cookies from "js-cookie";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = Cookies.get("easyhr_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      Cookies.remove("easyhr_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ─── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }).then((r) => r.data),
  register: (data: { email: string; full_name: string; password: string; role?: string }) =>
    api.post("/auth/register", data).then((r) => r.data),
};

// ─── Jobs ──────────────────────────────────────────────────────────────────────
export const jobsApi = {
  list: (params?: { status?: string; skip?: number; limit?: number }) =>
    api.get("/jobs/", { params }).then((r) => r.data),
  get: (id: string) => api.get(`/jobs/${id}`).then((r) => r.data),
  create: (data: unknown) => api.post("/jobs/", data).then((r) => r.data),
  update: (id: string, data: unknown) => api.patch(`/jobs/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/jobs/${id}`),
};

// ─── Candidates ────────────────────────────────────────────────────────────────
export const candidatesApi = {
  list: (params?: { search?: string; skip?: number; limit?: number }) =>
    api.get("/candidates/", { params }).then((r) => r.data),
  get: (id: string) => api.get(`/candidates/${id}`).then((r) => r.data),
  create: (data: unknown) => api.post("/candidates/", data).then((r) => r.data),
  update: (id: string, data: unknown) => api.patch(`/candidates/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/candidates/${id}`),
  uploadCV: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post(`/candidates/${id}/upload-cv`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    }).then((r) => r.data);
  },
  getCVUrl: (id: string) => api.get(`/candidates/${id}/cv-url`).then((r) => r.data),
};

// ─── Pipeline ──────────────────────────────────────────────────────────────────
export const pipelineApi = {
  createApplication: (data: unknown) =>
    api.post("/pipeline/applications", data).then((r) => r.data),
  listApplications: (params?: { job_id?: string; stage?: string }) =>
    api.get("/pipeline/applications", { params }).then((r) => r.data),
  getBoard: (jobId: string) => api.get(`/pipeline/board/${jobId}`).then((r) => r.data),
  moveStage: (appId: string, stage: string, notes?: string) =>
    api.post(`/pipeline/applications/${appId}/move`, { stage, notes }).then((r) => r.data),
  updateApplication: (appId: string, data: unknown) =>
    api.patch(`/pipeline/applications/${appId}`, data).then((r) => r.data),
};

// ─── Onboarding ────────────────────────────────────────────────────────────────
export const onboardingApi = {
  createChecklist: (data: unknown) =>
    api.post("/onboarding/checklists", data).then((r) => r.data),
  getChecklist: (id: string) =>
    api.get(`/onboarding/checklists/${id}`).then((r) => r.data),
  addTask: (checklistId: string, data: unknown) =>
    api.post(`/onboarding/checklists/${checklistId}/tasks`, data).then((r) => r.data),
  updateTask: (taskId: string, data: unknown) =>
    api.patch(`/onboarding/tasks/${taskId}`, data).then((r) => r.data),
};

// ─── AI ────────────────────────────────────────────────────────────────────────
export const aiApi = {
  score: (candidateId: string, jobId: string) =>
    api.post("/ai/score", { candidate_id: candidateId, job_id: jobId }).then((r) => r.data),
  generateEmail: (template: string, context: Record<string, unknown>) =>
    api.post("/ai/generate-email", { template, context }).then((r) => r.data),
  reprocessCV: (candidateId: string) =>
    api.post("/ai/reprocess-cv", { candidate_id: candidateId }).then((r) => r.data),
};
