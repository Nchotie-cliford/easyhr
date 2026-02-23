"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { onboardingApi } from "@/lib/api";
import { Loader2, CheckSquare, Square, Circle } from "lucide-react";
import { toast } from "sonner";
import type { OnboardingChecklist, TaskCategory } from "@/types";

const CATEGORY_COLORS: Record<TaskCategory, string> = {
  it_setup: "bg-blue-50 text-blue-700",
  paperwork: "bg-orange-50 text-orange-700",
  training: "bg-purple-50 text-purple-700",
  introduction: "bg-green-50 text-green-700",
  access: "bg-indigo-50 text-indigo-700",
  other: "bg-gray-100 text-gray-600",
};

const CATEGORY_LABELS: Record<TaskCategory, string> = {
  it_setup: "IT Setup",
  paperwork: "Paperwork",
  training: "Training",
  introduction: "Introduction",
  access: "Access",
  other: "Other",
};

export function OnboardingChecklistView({ checklistId }: { checklistId: string }) {
  const qc = useQueryClient();

  const { data: checklist, isLoading } = useQuery<OnboardingChecklist>({
    queryKey: ["checklist", checklistId],
    queryFn: () => onboardingApi.getChecklist(checklistId),
    refetchInterval: 5000,
  });

  const toggleTask = useMutation({
    mutationFn: ({ taskId, is_completed }: { taskId: string; is_completed: boolean }) =>
      onboardingApi.updateTask(taskId, { is_completed }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["checklist", checklistId] }),
    onError: () => toast.error("Failed to update task"),
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-32"><Loader2 className="w-5 h-5 animate-spin text-brand-500" /></div>;
  }
  if (!checklist) return null;

  // Group by category
  const groups: Record<string, typeof checklist.tasks> = {};
  checklist.tasks.forEach((t) => {
    if (!groups[t.category]) groups[t.category] = [];
    groups[t.category].push(t);
  });

  return (
    <div className="space-y-4">
      {/* Progress header */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-gray-900">Onboarding Progress</h3>
          <span className="text-lg font-bold text-brand-600">{checklist.progress}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2">
          <div
            className="bg-brand-600 h-2 rounded-full transition-all duration-500"
            style={{ width: `${checklist.progress}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1.5">
          {checklist.tasks.filter((t) => t.is_completed).length} of {checklist.tasks.length} tasks completed
        </p>
      </div>

      {/* Tasks by category */}
      {Object.entries(groups).map(([category, tasks]) => (
        <div key={category} className="card">
          <div className="px-4 py-3 border-b border-gray-50 flex items-center gap-2">
            <span className={`badge text-xs ${CATEGORY_COLORS[category as TaskCategory]}`}>
              {CATEGORY_LABELS[category as TaskCategory]}
            </span>
            <span className="text-xs text-gray-400">
              {tasks.filter((t) => t.is_completed).length}/{tasks.length}
            </span>
          </div>
          <div className="divide-y divide-gray-50">
            {tasks.sort((a, b) => a.sort_order - b.sort_order).map((task) => (
              <div
                key={task.id}
                className="px-4 py-3 flex items-start gap-3 hover:bg-gray-50 cursor-pointer group"
                onClick={() => toggleTask.mutate({ taskId: task.id, is_completed: !task.is_completed })}
              >
                <div className="mt-0.5 flex-shrink-0">
                  {task.is_completed
                    ? <CheckSquare className="w-4 h-4 text-green-500" />
                    : <Square className="w-4 h-4 text-gray-300 group-hover:text-brand-400" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${task.is_completed ? "line-through text-gray-400" : "text-gray-900"}`}>
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="text-xs text-gray-400 mt-0.5">{task.description}</p>
                  )}
                  {task.completed_at && (
                    <p className="text-xs text-green-500 mt-0.5">
                      Completed {new Date(task.completed_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
