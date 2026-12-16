"use client";

import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import type { ProgressState } from "@/hooks/useFilePipeline";

interface ProcessingPanelProps {
  progress: ProgressState;
  currentFileName: string;
}

export function ProcessingPanel({ progress, currentFileName }: ProcessingPanelProps) {
  // `current` is the file being worked on; count it as done only once it has a result.
  const done = progress.successCount + progress.failedCount;
  const percent = progress.total > 0 ? Math.round((done / progress.total) * 100) : 0;

  return (
    <section
      aria-live="polite"
      className="surface overflow-hidden shadow-sm animate-slide-down"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
        <Loader2 size={18} className="shrink-0 animate-spin text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            Processing file {Math.max(progress.current, 1)} of {progress.total}
          </p>
          <p className="truncate font-mono text-xs text-muted-foreground" title={currentFileName}>
            {currentFileName || "Preparing…"}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium">
          <span className="inline-flex items-center gap-1 text-success">
            <CheckCircle2 size={14} /> {progress.successCount}
          </span>
          <span
            className={
              progress.failedCount > 0
                ? "inline-flex items-center gap-1 text-destructive"
                : "inline-flex items-center gap-1 text-muted-foreground"
            }
          >
            <XCircle size={14} /> {progress.failedCount}
          </span>
          <span className="w-10 text-right font-mono tabular text-sm font-semibold text-foreground">
            {percent}%
          </span>
        </div>
      </div>
      <div className="h-1 w-full bg-muted">
        <div
          className="h-full bg-primary transition-[width] duration-300 ease-out"
          style={{ width: `${Math.max(percent, 3)}%` }}
        />
      </div>
    </section>
  );
}
