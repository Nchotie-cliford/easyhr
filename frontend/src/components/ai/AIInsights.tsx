import { Sparkles, MessageSquare, ThumbsUp, AlertTriangle } from "lucide-react";
import type { CandidateProfile } from "@/types";

interface Props { profile: CandidateProfile; }

export function AIInsights({ profile }: Props) {
  if (profile.processing_status !== "done") {
    return (
      <div className="card p-6 text-center">
        <Sparkles className="w-8 h-8 text-gray-300 mx-auto mb-2" />
        <p className="text-gray-500 font-medium text-sm">
          {profile.processing_status === "processing"
            ? "AI is analyzing the CV…"
            : profile.processing_status === "failed"
            ? "AI analysis failed. Try re-processing."
            : "Upload a CV to get AI insights."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* HR Summary */}
      {profile.hr_summary && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <h3 className="font-semibold text-gray-900">AI HR Summary</h3>
            {profile.ai_model_used && (
              <span className="badge bg-brand-50 text-brand-600 text-xs ml-auto">{profile.ai_model_used}</span>
            )}
          </div>
          <p className="text-gray-600 text-sm leading-relaxed">{profile.hr_summary}</p>
        </div>
      )}

      {/* Strengths & Red Flags */}
      {(profile.strengths?.length > 0 || profile.red_flags?.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {profile.strengths?.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <ThumbsUp className="w-4 h-4 text-green-500" />
                <h3 className="font-semibold text-gray-900 text-sm">Strengths</h3>
              </div>
              <ul className="space-y-1.5">
                {profile.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="text-green-500 mt-0.5 flex-shrink-0">✓</span> {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {profile.red_flags?.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-yellow-500" />
                <h3 className="font-semibold text-gray-900 text-sm">Points to Note</h3>
              </div>
              <ul className="space-y-1.5">
                {profile.red_flags.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="text-yellow-500 mt-0.5 flex-shrink-0">!</span> {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Interview Questions */}
      {profile.interview_questions?.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquare className="w-4 h-4 text-brand-500" />
            <h3 className="font-semibold text-gray-900">Suggested Interview Questions</h3>
          </div>
          <ol className="space-y-2.5">
            {profile.interview_questions.map((q, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="text-gray-700">{q}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
