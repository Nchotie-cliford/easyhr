"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { jobsApi, pipelineApi } from "@/lib/api";
import { KanbanBoard } from "@/components/pipeline/KanbanBoard";
import { Loader2, Kanban } from "lucide-react";
import type { Job } from "@/types";

export default function PipelinePage() {
  const [selectedJob, setSelectedJob] = useState<string>("");
  const qc = useQueryClient();

  const { data: jobs = [] } = useQuery<Job[]>({
    queryKey: ["jobs", "active"],
    queryFn: () => jobsApi.list({ status: "active" }),
  });

  const { data: board = [], isLoading } = useQuery({
    queryKey: ["board", selectedJob],
    queryFn: () => pipelineApi.getBoard(selectedJob),
    enabled: !!selectedJob,
  });

  return (
    <div className="flex flex-col h-full space-y-5">
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ATS Pipeline</h1>
          <p className="text-gray-500 text-sm mt-0.5">Drag & drop candidates between stages</p>
        </div>

        <select
          value={selectedJob}
          onChange={(e) => setSelectedJob(e.target.value)}
          className="input w-72"
        >
          <option value="">Select a job…</option>
          {(jobs as Job[]).map((j) => (
            <option key={j.id} value={j.id}>
              {j.title} ({j.application_count})
            </option>
          ))}
        </select>
      </div>

      {!selectedJob ? (
        <div className="card p-12 text-center">
          <Kanban className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Select a job to view its pipeline</p>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-7 h-7 animate-spin text-brand-500" />
        </div>
      ) : (
        <KanbanBoard
          board={board}
          jobId={selectedJob}
          onMoved={() => qc.invalidateQueries({ queryKey: ["board", selectedJob] })}
        />
      )}
    </div>
  );
}
