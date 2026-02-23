"use client";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { candidatesApi, aiApi } from "@/lib/api";
import { AIInsights } from "@/components/ai/AIInsights";
import { CVUpload } from "@/components/candidates/CVUpload";
import {
  ArrowLeft, Loader2, Mail, Phone, Linkedin, Github, Globe,
  RefreshCw, ExternalLink, Star,
} from "lucide-react";
import { toast } from "sonner";
import { formatDate, scoreBg } from "@/lib/utils";
import type { Candidate } from "@/types";

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: candidate, isLoading } = useQuery<Candidate>({
    queryKey: ["candidate", id],
    queryFn: () => candidatesApi.get(id),
  });

  const reprocess = useMutation({
    mutationFn: () => aiApi.reprocessCV(id),
    onSuccess: () => {
      toast.success("CV reprocessing queued!");
      setTimeout(() => qc.invalidateQueries({ queryKey: ["candidate", id] }), 3000);
    },
    onError: () => toast.error("Failed to reprocess CV"),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-7 h-7 animate-spin text-brand-500" />
      </div>
    );
  }
  if (!candidate) return <div className="text-gray-500">Candidate not found</div>;

  const profile = candidate.profile;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button onClick={() => router.back()} className="btn-secondary flex items-center gap-1.5 text-sm mt-0.5">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="w-12 h-12 bg-brand-100 rounded-xl flex items-center justify-center text-brand-700 font-bold text-lg">
              {candidate.first_name[0]}{candidate.last_name[0]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {candidate.first_name} {candidate.last_name}
              </h1>
              {profile?.current_title && (
                <p className="text-gray-500 text-sm">{profile.current_title} @ {profile.current_company}</p>
              )}
            </div>
            {profile?.processing_status === "done" && (
              <span className="badge bg-green-50 text-green-700 ml-auto">AI Analyzed</span>
            )}
            {profile?.processing_status === "processing" && (
              <span className="badge bg-yellow-50 text-yellow-700 ml-auto animate-pulse">Processing…</span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="space-y-5">
          {/* Contact */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Contact</h3>
            <div className="space-y-2 text-sm">
              <a href={`mailto:${candidate.email}`} className="flex items-center gap-2 text-gray-600 hover:text-brand-600">
                <Mail className="w-4 h-4" /> {candidate.email}
              </a>
              {candidate.phone && (
                <a href={`tel:${candidate.phone}`} className="flex items-center gap-2 text-gray-600">
                  <Phone className="w-4 h-4" /> {candidate.phone}
                </a>
              )}
              {candidate.linkedin_url && (
                <a href={candidate.linkedin_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-gray-600 hover:text-brand-600">
                  <Linkedin className="w-4 h-4" /> LinkedIn <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {candidate.github_url && (
                <a href={candidate.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-gray-600 hover:text-brand-600">
                  <Github className="w-4 h-4" /> GitHub <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Skills */}
          {profile?.skills && profile.skills.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-3">Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((s, i) => (
                  <span key={i} className={`badge text-xs ${
                    s.level === "expert" ? "bg-brand-100 text-brand-700" :
                    s.level === "advanced" ? "bg-indigo-50 text-indigo-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Languages */}
          {profile?.languages && profile.languages.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-3">Languages</h3>
              <div className="space-y-1.5 text-sm">
                {profile.languages.map((l, i) => (
                  <div key={i} className="flex justify-between text-gray-600">
                    <span>{l.lang}</span>
                    <span className="text-gray-400 capitalize">{l.level}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CV Upload */}
          <CVUpload
            candidateId={id}
            currentFilename={candidate.cv_filename}
            onUploaded={() => qc.invalidateQueries({ queryKey: ["candidate", id] })}
          />

          {/* Reprocess button */}
          {candidate.cv_s3_key && (
            <button
              onClick={() => reprocess.mutate()}
              disabled={reprocess.isPending}
              className="btn-secondary w-full flex items-center justify-center gap-2 text-sm"
            >
              <RefreshCw className={`w-4 h-4 ${reprocess.isPending ? "animate-spin" : ""}`} />
              Re-analyze CV
            </button>
          )}
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Experience */}
          {profile?.experience && profile.experience.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Work Experience</h3>
              <div className="space-y-4">
                {profile.experience.map((e, i) => (
                  <div key={i} className="border-l-2 border-brand-200 pl-4">
                    <p className="font-medium text-gray-900">{e.title}</p>
                    <p className="text-sm text-brand-600">{e.company}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {e.start_date} – {e.current ? "Present" : e.end_date}
                    </p>
                    {e.description && <p className="text-sm text-gray-600 mt-1">{e.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Education */}
          {profile?.education && profile.education.length > 0 && (
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-3">Education</h3>
              <div className="space-y-2">
                {profile.education.map((e, i) => (
                  <div key={i} className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{e.degree}</p>
                      <p className="text-xs text-gray-500">{e.institution}</p>
                    </div>
                    {e.year && <span className="text-xs text-gray-400">{e.year}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Insights */}
          {profile && <AIInsights profile={profile} />}
        </div>
      </div>
    </div>
  );
}
