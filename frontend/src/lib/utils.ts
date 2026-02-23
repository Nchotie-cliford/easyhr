import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatSalary(min?: number, max?: number, currency = "EUR"): string {
  if (!min && !max) return "Negotiable";
  const fmt = (n: number) =>
    new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(n);
  if (min && max) return `${fmt(min)} – ${fmt(max)} ${currency}`;
  if (min) return `from ${fmt(min)} ${currency}`;
  return `up to ${fmt(max!)} ${currency}`;
}

export function scoreColor(score?: number): string {
  if (!score) return "text-gray-400";
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-yellow-600";
  return "text-red-500";
}

export function scoreBg(score?: number): string {
  if (!score) return "bg-gray-100 text-gray-500";
  if (score >= 80) return "bg-green-50 text-green-700";
  if (score >= 60) return "bg-yellow-50 text-yellow-700";
  return "bg-red-50 text-red-600";
}

export function recommendationLabel(rec?: string): string {
  const map: Record<string, string> = {
    strong_yes: "Strong Yes",
    yes: "Yes",
    maybe: "Maybe",
    no: "No",
  };
  return map[rec ?? ""] ?? "—";
}

export function stageLabel(stage: string): string {
  const map: Record<string, string> = {
    applied: "Applied",
    cv_screening: "CV Screening",
    phone_screen: "Phone Screen",
    technical_interview: "Technical Interview",
    hr_interview: "HR Interview",
    offer: "Offer",
    hired: "Hired",
    rejected: "Rejected",
  };
  return map[stage] ?? stage;
}

export function stageColor(stage: string): string {
  const map: Record<string, string> = {
    applied: "bg-blue-50 text-blue-700",
    cv_screening: "bg-purple-50 text-purple-700",
    phone_screen: "bg-indigo-50 text-indigo-700",
    technical_interview: "bg-orange-50 text-orange-700",
    hr_interview: "bg-pink-50 text-pink-700",
    offer: "bg-teal-50 text-teal-700",
    hired: "bg-green-50 text-green-700",
    rejected: "bg-red-50 text-red-600",
  };
  return map[stage] ?? "bg-gray-50 text-gray-600";
}
