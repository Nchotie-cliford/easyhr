"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jobsApi } from "@/lib/api";
import { Plus, Loader2, Briefcase, MapPin, Users, MoreVertical } from "lucide-react";
import { formatDate, formatSalary } from "@/lib/utils";
import { toast } from "sonner";
import { CreateJobModal } from "@/components/jobs/CreateJobModal";
import type { Job } from "@/types";
import Link from "next/link";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-50 text-green-700",
  draft: "bg-gray-100 text-gray-600",
  paused: "bg-yellow-50 text-yellow-700",
  closed: "bg-red-50 text-red-600",
};

export default function JobsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const qc = useQueryClient();

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ["jobs", statusFilter],
    queryFn: () => jobsApi.list(statusFilter !== "all" ? { status: statusFilter } : {}),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      jobsApi.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["jobs"] }),
    onError: () => toast.error("Failed to update job status"),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
          <p className="text-gray-500 text-sm mt-0.5">{jobs.length} positions</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Job
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {["all", "active", "draft", "paused", "closed"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
              statusFilter === s
                ? "bg-brand-600 text-white"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Job cards */}
      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="card p-12 text-center">
          <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No jobs found</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary mt-4 inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create first job
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {jobs.map((job) => (
            <div key={job.id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-brand-50 rounded-lg flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-brand-600" />
                </div>
                <span className={`badge ${STATUS_COLORS[job.status]}`}>{job.status}</span>
              </div>
              <Link href={`/jobs/${job.id}`} className="block">
                <h3 className="font-semibold text-gray-900 hover:text-brand-600 transition-colors mb-1">
                  {job.title}
                </h3>
              </Link>
              {job.department && <p className="text-xs text-gray-400 mb-2">{job.department}</p>}

              <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                {job.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {job.location}
                    {job.remote_ok && " · Remote OK"}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" /> {job.application_count} applicants
                </span>
              </div>

              {(job.salary_min || job.salary_max) && (
                <p className="text-xs text-gray-500 mb-3">
                  {formatSalary(job.salary_min, job.salary_max, job.salary_currency)}
                </p>
              )}

              <div className="flex flex-wrap gap-1 mb-3">
                {job.required_skills.slice(0, 4).map((s, i) => (
                  <span key={i} className="badge bg-gray-100 text-gray-600">{s}</span>
                ))}
                {job.required_skills.length > 4 && (
                  <span className="badge bg-gray-100 text-gray-400">+{job.required_skills.length - 4}</span>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-400">{formatDate(job.created_at)}</span>
                <div className="flex gap-2">
                  <Link href={`/pipeline?job=${job.id}`} className="text-xs text-brand-600 hover:underline font-medium">
                    Pipeline →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateJobModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            qc.invalidateQueries({ queryKey: ["jobs"] });
            setShowCreate(false);
          }}
        />
      )}
    </div>
  );
}
