"use client";
import {
  DragDropContext, Droppable, Draggable, DropResult,
} from "@hello-pangea/dnd";
import { useMutation } from "@tanstack/react-query";
import { pipelineApi } from "@/lib/api";
import { toast } from "sonner";
import { stageLabel, stageColor, scoreBg } from "@/lib/utils";
import type { PipelineSummary, Application, PipelineStage } from "@/types";
import Link from "next/link";

interface Props {
  board: PipelineSummary[];
  jobId: string;
  onMoved: () => void;
}

export function KanbanBoard({ board, jobId, onMoved }: Props) {
  const moveStage = useMutation({
    mutationFn: ({ appId, stage }: { appId: string; stage: string }) =>
      pipelineApi.moveStage(appId, stage),
    onSuccess: () => { toast.success("Candidate moved!"); onMoved(); },
    onError: () => toast.error("Failed to move candidate"),
  });

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const { draggableId, destination } = result;
    const targetStage = destination.droppableId as PipelineStage;
    moveStage.mutate({ appId: draggableId, stage: targetStage });
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4 h-full">
        {board.map((col) => (
          <KanbanColumn key={col.stage} column={col} />
        ))}
      </div>
    </DragDropContext>
  );
}

function KanbanColumn({ column }: { column: PipelineSummary }) {
  return (
    <div className="flex-shrink-0 w-64">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className={`badge text-xs font-semibold ${stageColor(column.stage)}`}>
          {stageLabel(column.stage)}
        </span>
        <span className="text-xs text-gray-400 font-medium">{column.count}</span>
      </div>

      <Droppable droppableId={column.stage}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`min-h-[200px] rounded-xl p-2 space-y-2 transition-colors ${
              snapshot.isDraggingOver ? "bg-brand-50 ring-2 ring-brand-300" : "bg-gray-100/60"
            }`}
          >
            {column.applications.map((app, index) => (
              <Draggable key={app.id} draggableId={app.id} index={index}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    className={`transition-all ${snapshot.isDragging ? "rotate-1 shadow-xl opacity-90" : ""}`}
                  >
                    <ApplicationCard app={app} />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
            {column.count === 0 && !snapshot.isDraggingOver && (
              <p className="text-xs text-gray-400 text-center py-4">Empty</p>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
}

function ApplicationCard({ app }: { app: Application }) {
  const candidate = app.candidate;

  return (
    <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 text-xs font-bold flex-shrink-0">
          {candidate?.first_name?.[0]}{candidate?.last_name?.[0]}
        </div>
        <div className="min-w-0 flex-1">
          <Link
            href={`/candidates/${app.candidate_id}`}
            onClick={(e) => e.stopPropagation()}
            className="text-xs font-semibold text-gray-900 hover:text-brand-600 truncate block"
          >
            {candidate?.first_name} {candidate?.last_name}
          </Link>
          {candidate?.profile?.current_title && (
            <p className="text-xs text-gray-400 truncate">{candidate.profile.current_title}</p>
          )}
        </div>
      </div>

      {/* AI Score */}
      {app.ai_score != null && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400">AI Score</span>
          <span className={`badge text-xs font-semibold ${scoreBg(app.ai_score)}`}>
            {Math.round(app.ai_score)}
          </span>
        </div>
      )}

      {/* Recommendation */}
      {app.ai_recommendation && (
        <div className="mt-1">
          <span className={`text-xs ${
            app.ai_recommendation === "strong_yes" || app.ai_recommendation === "yes"
              ? "text-green-600"
              : app.ai_recommendation === "maybe"
              ? "text-yellow-600"
              : "text-red-500"
          }`}>
            AI: {app.ai_recommendation.replace("_", " ")}
          </span>
        </div>
      )}

      {/* Skills preview */}
      {candidate?.profile?.skills?.length ? (
        <div className="flex flex-wrap gap-1 mt-2">
          {candidate.profile.skills.slice(0, 3).map((s, i) => (
            <span key={i} className="badge bg-gray-100 text-gray-500 text-xs">{s.name}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
