"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { pipelineApi, onboardingApi } from "@/lib/api";
import { Loader2, CheckSquare, Plus } from "lucide-react";
import { toast } from "sonner";
import { OnboardingChecklistView } from "@/components/onboarding/OnboardingChecklistView";
import type { Application } from "@/types";

export default function OnboardingPage() {
  const [selectedApp, setSelectedApp] = useState<string>("");
  const [checklistId, setChecklistId] = useState<string>("");
  const qc = useQueryClient();

  const { data: hired = [], isLoading } = useQuery<Application[]>({
    queryKey: ["applications", "hired"],
    queryFn: () => pipelineApi.listApplications({ stage: "hired" }),
  });

  const createChecklist = useMutation({
    mutationFn: (appId: string) => onboardingApi.createChecklist({ application_id: appId }),
    onSuccess: (data) => {
      setChecklistId(data.id);
      toast.success("Onboarding checklist created!");
      qc.invalidateQueries({ queryKey: ["checklist"] });
    },
    onError: () => toast.error("Failed to create checklist"),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Onboarding</h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage onboarding tasks for hired candidates</p>
      </div>

      {/* Hired candidates list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Hired list */}
          <div className="card divide-y divide-gray-50">
            <div className="px-4 py-3 font-semibold text-gray-900 text-sm">
              Hired Candidates ({hired.length})
            </div>
            {hired.length === 0 && (
              <p className="px-4 py-6 text-gray-400 text-sm text-center">
                No hired candidates yet
              </p>
            )}
            {hired.map((app) => (
              <button
                key={app.id}
                onClick={() => setSelectedApp(app.id)}
                className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors ${
                  selectedApp === app.id ? "bg-brand-50" : ""
                }`}
              >
                <p className="font-medium text-gray-900 text-sm">
                  {app.candidate?.first_name} {app.candidate?.last_name}
                </p>
                <p className="text-xs text-gray-400">{app.job?.title}</p>
              </button>
            ))}
          </div>

          {/* Right: Checklist */}
          <div className="lg:col-span-2">
            {selectedApp ? (
              <div className="space-y-4">
                {!checklistId && (
                  <button
                    onClick={() => createChecklist.mutate(selectedApp)}
                    disabled={createChecklist.isPending}
                    className="btn-primary flex items-center gap-2"
                  >
                    {createChecklist.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    Create Onboarding Checklist
                  </button>
                )}
                {checklistId && (
                  <OnboardingChecklistView checklistId={checklistId} />
                )}
              </div>
            ) : (
              <div className="card p-12 text-center h-full flex flex-col items-center justify-center">
                <CheckSquare className="w-12 h-12 text-gray-300 mb-3" />
                <p className="text-gray-500 font-medium">Select a candidate to manage onboarding</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
