"use client";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { useMutation } from "@tanstack/react-query";
import { candidatesApi } from "@/lib/api";
import { Upload, FileText, Loader2, CheckCircle } from "lucide-react";
import { toast } from "sonner";

interface Props {
  candidateId: string;
  currentFilename?: string;
  onUploaded: () => void;
}

export function CVUpload({ candidateId, currentFilename, onUploaded }: Props) {
  const [done, setDone] = useState(false);

  const upload = useMutation({
    mutationFn: (file: File) => candidatesApi.uploadCV(candidateId, file),
    onSuccess: () => {
      setDone(true);
      toast.success("CV uploaded! AI analysis queued.");
      onUploaded();
      setTimeout(() => setDone(false), 3000);
    },
    onError: () => toast.error("Upload failed. Check file format (PDF/DOCX/TXT) and size (max 10 MB)."),
  });

  const onDrop = useCallback(
    (files: File[]) => { if (files[0]) upload.mutate(files[0]); },
    [upload]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
    },
    maxFiles: 1,
    disabled: upload.isPending,
  });

  return (
    <div className="card p-5">
      <h3 className="font-semibold text-gray-900 mb-3">CV / Resume</h3>
      {currentFilename && (
        <div className="flex items-center gap-2 text-sm text-gray-600 mb-3 p-2 bg-gray-50 rounded-lg">
          <FileText className="w-4 h-4 text-brand-500 flex-shrink-0" />
          <span className="truncate">{currentFilename}</span>
        </div>
      )}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          isDragActive
            ? "border-brand-500 bg-brand-50"
            : "border-gray-200 hover:border-brand-400 hover:bg-gray-50"
        }`}
      >
        <input {...getInputProps()} />
        {upload.isPending ? (
          <div className="flex flex-col items-center gap-2 text-brand-600">
            <Loader2 className="w-6 h-6 animate-spin" />
            <p className="text-sm font-medium">Uploading…</p>
          </div>
        ) : done ? (
          <div className="flex flex-col items-center gap-2 text-green-600">
            <CheckCircle className="w-6 h-6" />
            <p className="text-sm font-medium">Uploaded!</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-gray-400">
            <Upload className="w-6 h-6" />
            <p className="text-sm font-medium text-gray-600">
              {isDragActive ? "Drop CV here" : currentFilename ? "Drop new CV to replace" : "Drop CV here"}
            </p>
            <p className="text-xs">PDF, DOCX, TXT • max 10 MB</p>
          </div>
        )}
      </div>
    </div>
  );
}
