"use client";
import { useQuery } from "@tanstack/react-query";
import { jobsApi, candidatesApi, pipelineApi } from "@/lib/api";
import { Users, Briefcase, TrendingUp, CheckCircle, Loader2, Star } from "lucide-react";
import { formatDate, scoreBg } from "@/lib/utils";
import type { Job, Application } from "@/types";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function DashboardPage() {
  const { data: jobs = [], isLoading: jobsLoading } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => jobsApi.list({ limit: 100 }),
  });
  const { data: candidates = [], isLoading: candLoading } = useQuery({
    queryKey: ["candidates"],
    queryFn: () => candidatesApi.list({ limit: 100 }),
  });
  const { data: applications = [], isLoading: appLoading } = useQuery({
    queryKey: ["applications"],
    queryFn: () => pipelineApi.listApplications(),
  });

  const isLoading = jobsLoading || candLoading || appLoading;

  const activeJobs = (jobs as Job[]).filter((j) => j.status === "active").length;
  const hired = (applications as Application[]).filter((a) => a.status === "hired").length;
  const avgScore = (() => {
    const scored = (applications as Application[]).filter((a) => a.ai_score != null);
    if (!scored.length) return 0;
    return Math.round(scored.reduce((s, a) => s + (a.ai_score ?? 0), 0) / scored.length);
  })();

  // Stage distribution data for chart
  const stageData = [
    "applied", "cv_screening", "phone_screen", "technical_interview", "hr_interview", "offer",
  ].map((stage) => ({
    name: stage.replace("_", " ").replace("technical", "tech"),
    count: (applications as Application[]).filter((a) => a.current_stage === stage).length,
  }));

  const recentApplications = [...(applications as Application[])]
    .sort((a, b) => new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime())
    .slice(0, 8);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Overview of your recruiting pipeline</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Briefcase className="w-5 h-5 text-brand-600" />} label="Active Jobs" value={activeJobs} sub={`${(jobs as Job[]).length} total`} color="brand" />
        <StatCard icon={<Users className="w-5 h-5 text-purple-600" />} label="Candidates" value={(candidates as unknown[]).length} sub="in talent pool" color="purple" />
        <StatCard icon={<TrendingUp className="w-5 h-5 text-orange-600" />} label="Applications" value={(applications as Application[]).length} sub="all time" color="orange" />
        <StatCard icon={<CheckCircle className="w-5 h-5 text-green-600" />} label="Hired" value={hired} sub="this period" color="green" />
      </div>

      {/* Charts + Avg Score */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pipeline bar chart */}
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold text-gray-900 mb-4">Pipeline Overview</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stageData} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* AI Score card */}
        <div className="card p-5 flex flex-col items-center justify-center gap-3">
          <Star className="w-8 h-8 text-yellow-500" />
          <p className="text-sm text-gray-500 font-medium">Avg AI Score</p>
          <p className="text-5xl font-bold text-gray-900">{avgScore}</p>
          <p className="text-xs text-gray-400">out of 100</p>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="card">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Recent Applications</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {recentApplications.map((app) => (
            <div key={app.id} className="px-5 py-3 flex items-center gap-4 hover:bg-gray-50">
              <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-semibold text-sm flex-shrink-0">
                {app.candidate?.first_name?.[0]}{app.candidate?.last_name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {app.candidate?.first_name} {app.candidate?.last_name}
                </p>
                <p className="text-xs text-gray-400 truncate">{app.job?.title}</p>
              </div>
              {app.ai_score != null && (
                <span className={`badge ${scoreBg(app.ai_score)} tabular-nums`}>
                  {app.ai_score}
                </span>
              )}
              <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(app.applied_at)}</span>
            </div>
          ))}
          {!recentApplications.length && (
            <p className="px-5 py-8 text-center text-gray-400 text-sm">No applications yet</p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon, label, value, sub, color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: string;
  color: string;
}) {
  const bg: Record<string, string> = {
    brand: "bg-brand-50",
    purple: "bg-purple-50",
    orange: "bg-orange-50",
    green: "bg-green-50",
  };
  return (
    <div className="card p-5">
      <div className={`w-10 h-10 rounded-lg ${bg[color]} flex items-center justify-center mb-3`}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm font-medium text-gray-700">{label}</p>
      <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
    </div>
  );
}
