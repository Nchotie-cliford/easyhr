import Link from "next/link";
import { Mail, FileText, Clock, CheckCircle, AlertCircle } from "lucide-react";
import type { Candidate } from "@/types";
import { formatDate, scoreBg } from "@/lib/utils";

interface Props { candidate: Candidate; }

const STATUS_ICON = {
  done: <CheckCircle className="w-3.5 h-3.5 text-green-500" />,
  processing: <Clock className="w-3.5 h-3.5 text-yellow-500 animate-pulse" />,
  failed: <AlertCircle className="w-3.5 h-3.5 text-red-500" />,
  pending: <Clock className="w-3.5 h-3.5 text-gray-400" />,
};

export function CandidateCard({ candidate }: Props) {
  const profile = candidate.profile;

  return (
    <Link href={`/candidates/${candidate.id}`} className="card p-5 block hover:shadow-md transition-shadow group">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-11 h-11 rounded-xl bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-sm flex-shrink-0">
          {candidate.first_name[0]}{candidate.last_name[0]}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 group-hover:text-brand-600 truncate">
            {candidate.first_name} {candidate.last_name}
          </p>
          {profile?.current_title ? (
            <p className="text-xs text-gray-400 truncate">{profile.current_title}</p>
          ) : (
            <p className="text-xs text-gray-400">{formatDate(candidate.created_at)}</p>
          )}
        </div>

        {/* AI status indicator */}
        {profile && (
          <div className="flex items-center gap-1 text-xs text-gray-400">
            {STATUS_ICON[profile.processing_status as keyof typeof STATUS_ICON]}
          </div>
        )}
      </div>

      {/* Email */}
      <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-2">
        <Mail className="w-3 h-3" />
        <span className="truncate">{candidate.email}</span>
      </div>

      {/* Skills preview */}
      {profile?.skills && profile.skills.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {profile.skills.slice(0, 4).map((s, i) => (
            <span key={i} className="badge bg-gray-100 text-gray-600 text-xs">{s.name}</span>
          ))}
          {profile.skills.length > 4 && (
            <span className="badge bg-gray-100 text-gray-400 text-xs">+{profile.skills.length - 4}</span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        {/* CV indicator */}
        <div className={`flex items-center gap-1 text-xs ${candidate.cv_filename ? "text-brand-600" : "text-gray-400"}`}>
          <FileText className="w-3 h-3" />
          {candidate.cv_filename ? "CV uploaded" : "No CV"}
        </div>

        {/* Exp */}
        {profile?.years_of_experience != null && (
          <span className="text-xs text-gray-500">
            {profile.years_of_experience}y exp
          </span>
        )}
      </div>
    </Link>
  );
}
