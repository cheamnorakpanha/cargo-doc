"use client";

import React, { useRef, useState } from "react";
import { Upload, AlertCircle, FileText, FileSpreadsheet } from "lucide-react";
import { ACCEPTED_FILE_TYPES, getFileError } from "@/utils/files";
import { cn } from "@/utils/cn";

export const MAX_FILES_PER_BATCH = 50;

/** Validates a batch; returns the files to process or an error message. */
export function validateFileBatch(files: File[]): { files: File[]; error: string | null } {
  if (files.length > MAX_FILES_PER_BATCH) {
    return { files: [], error: `You can upload at most ${MAX_FILES_PER_BATCH} files at once.` };
  }
  for (const file of files) {
    const error = getFileError(file);
    if (error) return { files: [], error };
  }
  return { files, error: null };
}

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}

export function FileDropzone({ onFilesSelected, disabled = false }: FileDropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const { files, error } = validateFileBatch(Array.from(list));
    setErrorMsg(error);
    if (files.length > 0) onFilesSelected(files);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    if (e.type === "dragenter" || e.type === "dragover") setIsDragActive(true);
    else if (e.type === "dragleave") setIsDragActive(false);
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPTED_FILE_TYPES}
        onChange={(e) => {
          handleFiles(e.target.files);
          // Allow re-selecting the same file(s) later.
          e.target.value = "";
        }}
        className="hidden"
        disabled={disabled}
      />
      <button
        type="button"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={(e) => {
          handleDrag(e);
          setIsDragActive(false);
          if (!disabled) handleFiles(e.dataTransfer.files);
        }}
        onClick={() => !disabled && fileInputRef.current?.click()}
        disabled={disabled}
        className={cn(
          "group relative flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-all",
          "bg-card disabled:pointer-events-none disabled:opacity-50",
          isDragActive
            ? "border-primary bg-primary/4"
            : "border-border hover:border-primary/50 hover:bg-accent/40",
        )}
      >


        <div
          className={cn(
            "mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-transform",
            isDragActive ? "scale-110 -translate-y-1" : "group-hover:-translate-y-0.5",
          )}
        >
          <Upload size={24} />
        </div>

        <p className="text-base font-semibold text-foreground">
          {isDragActive ? "Drop to start extracting" : "Drop PDF or Excel files here"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          or <span className="font-medium text-primary underline-offset-2 group-hover:underline">browse your device</span>
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1">
            <FileText size={12} /> PDF (text or scanned)
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1">
            <FileSpreadsheet size={12} /> Excel .xlsx / .xls
          </span>
          <span className="rounded-full border border-border px-2.5 py-1">
            Up to {MAX_FILES_PER_BATCH} files · 30 MB each
          </span>
        </div>
      </button>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive animate-fade-in"
        >
          <AlertCircle size={14} className="shrink-0" />
          {errorMsg}
        </div>
      )}
    </div>
  );
}
