"use client";
import { getCurrentUser } from "@/lib/auth";
import { Bell } from "lucide-react";
import { usePathname } from "next/navigation";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/candidates": "Candidates",
  "/jobs": "Jobs",
  "/pipeline": "ATS Pipeline",
  "/onboarding": "Onboarding",
};

export function Header() {
  const pathname = usePathname();
  const user = getCurrentUser();

  const title = Object.entries(PAGE_TITLES).find(([key]) => pathname.startsWith(key))?.[1] ?? "EasyHR";

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      <h2 className="font-semibold text-gray-900">{title}</h2>
      <div className="flex items-center gap-3">
        <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100">
          <Bell className="w-4 h-4 text-gray-500" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
            {user?.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("") || "?"}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-gray-900 leading-tight">{user?.full_name || "User"}</p>
            <p className="text-xs text-gray-400 capitalize">{user?.role?.replace("_", " ") || ""}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
