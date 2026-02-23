"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { jobsApi } from "@/lib/api";
import { toast } from "sonner";
import { X, Loader2, Plus } from "lucide-react";
import { useState } from "react";

const schema = z.object({
  title: z.string().min(2),
  department: z.string().optional(),
  location: z.string().optional(),
  remote_ok: z.boolean().default(false),
  job_type: z.enum(["full_time", "part_time", "contract", "internship", "freelance"]),
  description: z.string().min(20),
  requirements: z.string().optional(),
  salary_min: z.number().optional(),
  salary_max: z.number().optional(),
  salary_currency: z.string().default("EUR"),
});
type FormData = z.infer<typeof schema>;

export function CreateJobModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");

  const { register, handleSubmit, formState: { errors }, control } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { job_type: "full_time", remote_ok: false, salary_currency: "EUR" },
  });

  const create = useMutation({
    mutationFn: (data: FormData) => jobsApi.create({ ...data, required_skills: skills }),
    onSuccess: () => { toast.success("Job created!"); onCreated(); },
    onError: () => toast.error("Failed to create job"),
  });

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) setSkills([...skills, s]);
    setSkillInput("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Create Job Posting</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <form onSubmit={handleSubmit((d) => create.mutate(d))} className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Title *</label>
              <input {...register("title")} className="input" placeholder="Senior Backend Engineer" />
              {errors.title && <p className="text-red-500 text-xs mt-1">Required (min 2 chars)</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
              <input {...register("department")} className="input" placeholder="Engineering" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <input {...register("location")} className="input" placeholder="Berlin, Germany" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Type</label>
              <select {...register("job_type")} className="input">
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="freelance">Freelance</option>
              </select>
            </div>
            <div className="flex items-center gap-2 mt-5">
              <Controller
                name="remote_ok"
                control={control}
                render={({ field }) => (
                  <input
                    type="checkbox"
                    id="remote"
                    checked={field.value}
                    onChange={field.onChange}
                    className="w-4 h-4 accent-brand-600"
                  />
                )}
              />
              <label htmlFor="remote" className="text-sm text-gray-700">Remote OK</label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <textarea {...register("description")} rows={4} className="input resize-none" placeholder="Describe the role, team, and what you're building…" />
            {errors.description && <p className="text-red-500 text-xs mt-1">Min 20 characters</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Requirements</label>
            <textarea {...register("requirements")} rows={3} className="input resize-none" placeholder="5+ years Python, experience with FastAPI…" />
          </div>

          {/* Salary */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Salary</label>
              <input {...register("salary_min", { valueAsNumber: true })} type="number" className="input" placeholder="60000" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Salary</label>
              <input {...register("salary_max", { valueAsNumber: true })} type="number" className="input" placeholder="90000" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
              <select {...register("salary_currency")} className="input">
                <option>EUR</option><option>USD</option><option>GBP</option><option>CHF</option>
              </select>
            </div>
          </div>

          {/* Skills */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Required Skills</label>
            <div className="flex gap-2">
              <input
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
                className="input flex-1"
                placeholder="Python, React, SQL…"
              />
              <button type="button" onClick={addSkill} className="btn-secondary flex items-center gap-1 text-sm">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {skills.map((s) => (
                  <span key={s} className="badge bg-brand-50 text-brand-700 cursor-pointer" onClick={() => setSkills(skills.filter((x) => x !== s))}>
                    {s} ×
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={create.isPending} className="btn-primary flex-1 flex items-center justify-center gap-2">
              {create.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Job
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
