"use client";

import React, { useMemo, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import {
  Plus,
  Undo2,
  Trash2,
  Upload,
  Layers,
  AlertTriangle,
  Copy as CopyIcon,
  ListChecks,
  ScanText,
  MousePointerClick,
  Download,
  type LucideIcon,
} from "lucide-react";
import { useFilePipeline } from "@/hooks/useFilePipeline";
import { FileDropzone, validateFileBatch } from "./FileDropzone";
import { ProcessingPanel } from "./ProcessingPanel";
import { DataTable, type RecordFilter } from "./DataTable";
import { ACCEPTED_FILE_TYPES } from "@/utils/files";
import { VALIDATION } from "@/features/parser/validation";
import { ModuleType, isFullyChecked } from "@/features/parser/fields";
import { buttonClass, cn } from "@/utils/cn";

interface ModuleWorkspaceProps {
  moduleType: ModuleType;
  title: string;
  description: string;
  icon: LucideIcon;
}

export function ModuleWorkspace({
  moduleType,
  title,
  description,
  icon: Icon,
}: ModuleWorkspaceProps) {
  const {
    records,
    isLoaded,
    isProcessing,
    currentFileName,
    progress,
    clearRecords,
    updateRecord,
    deleteRecord,
    undoDelete,
    canUndo,
    processFiles,
  } = useFilePipeline(moduleType);

  const [filter, setFilter] = useState<RecordFilter>("all");
  const [pageDrag, setPageDrag] = useState(false);
  const dragDepth = useRef(0);

  const stats = useMemo(() => {
    const issues = records.filter((r) => !r.isValid).length;
    const duplicates = records.filter((r) =>
      r.validationErrors.includes(VALIDATION.DUPLICATE_VIN),
    ).length;
    const checked = records.filter((r) => isFullyChecked(r, moduleType)).length;
    return { total: records.length, issues, duplicates, checked };
  }, [records, moduleType]);

  const startFiles = (list: File[]) => {
    const { files, error } = validateFileBatch(list);
    if (error) {
      toast.error(error);
      return;
    }
    if (files.length > 0) processFiles(files);
  };

  const hasRecords = records.length > 0;
  const showEmpty = isLoaded && !isProcessing && !hasRecords;

  // Once there are records, the whole page accepts dropped files.
  const dropHandlers = hasRecords
    ? {
        onDragEnter: (e: React.DragEvent) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          dragDepth.current += 1;
          setPageDrag(true);
        },
        onDragOver: (e: React.DragEvent) => {
          if (e.dataTransfer.types.includes("Files")) e.preventDefault();
        },
        onDragLeave: () => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setPageDrag(false);
        },
        onDrop: (e: React.DragEvent) => {
          e.preventDefault();
          dragDepth.current = 0;
          setPageDrag(false);
          if (isProcessing) {
            toast.error("Wait for the current files to finish.");
            return;
          }
          startFiles(Array.from(e.dataTransfer.files));
        },
      }
    : {};

  return (
    <div className="relative min-h-full" {...dropHandlers}>
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 px-4 py-5 md:px-8 md:py-7">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canUndo && (
              <button onClick={undoDelete} className={buttonClass("secondary", "md")}>
                <Undo2 size={15} /> Undo
              </button>
            )}
            {hasRecords && (
              <button
                onClick={() => {
                  clearRecords();
                  setFilter("all");
                  toast.success(`Cleared ${records.length} records. Use Undo to restore them.`);
                }}
                disabled={isProcessing}
                className={buttonClass("danger", "md")}
              >
                <Trash2 size={15} /> Clear all
              </button>
            )}
            {(hasRecords || isProcessing) && (
              <label
                className={buttonClass(
                  "primary",
                  "md",
                  isProcessing ? "pointer-events-none opacity-50" : undefined,
                )}
                aria-disabled={isProcessing}
              >
                <Plus size={16} /> Add files
                <input
                  type="file"
                  multiple
                  accept={ACCEPTED_FILE_TYPES}
                  disabled={isProcessing}
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    // Reset so selecting the same file again still fires onChange.
                    e.target.value = "";
                    startFiles(files);
                  }}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </header>

        {/* Loading skeleton while records are read from storage */}
        {!isLoaded && (
          <div className="space-y-4" aria-hidden>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[76px] animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
            <div className="h-80 animate-pulse rounded-xl bg-muted" />
          </div>
        )}

        {isProcessing && (
          <ProcessingPanel progress={progress} currentFileName={currentFileName} />
        )}

        {/* Empty state */}
        {showEmpty && (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-4 md:py-10">
            <FileDropzone onFilesSelected={processFiles} />
            <ol className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  icon: ScanText,
                  title: "Extract",
                  text: "Text is read from each PDF; scanned pages are OCR'd on this device.",
                },
                {
                  icon: MousePointerClick,
                  title: "Review",
                  text: "Click any row to see it full size, copy values and tick your checks.",
                },
                {
                  icon: Download,
                  title: "Export",
                  text: "Download the verified records as Excel or JSON.",
                },
              ].map((step, i) => (
                <li key={step.title} className="flex gap-3 rounded-xl border border-border bg-card/60 p-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <step.icon size={15} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">
                      <span className="mr-1.5 font-mono text-xs text-muted-foreground">{i + 1}</span>
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {hasRecords && (
          <>
            {/* Stat tiles double as filter shortcuts */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatTile
                icon={Layers}
                label="Records"
                value={stats.total}
                active={filter === "all"}
                onClick={() => setFilter("all")}
              />
              <StatTile
                icon={AlertTriangle}
                label="Need review"
                value={stats.issues}
                tone={stats.issues > 0 ? "danger" : "muted"}
                active={filter === "issues"}
                onClick={() => setFilter("issues")}
              />
              <StatTile
                icon={CopyIcon}
                label="Duplicate VINs"
                value={stats.duplicates}
                tone={stats.duplicates > 0 ? "warning" : "muted"}
                active={false}
                onClick={() => setFilter("issues")}
              />
              <StatTile
                icon={ListChecks}
                label="Fully checked"
                value={stats.checked}
                suffix={` / ${stats.total}`}
                progress={stats.total ? stats.checked / stats.total : 0}
                tone="success"
                active={filter === "unchecked"}
                onClick={() => setFilter("unchecked")}
                hint="Show unchecked"
              />
            </div>

            <DataTable
              data={records}
              moduleType={moduleType}
              updateRecord={updateRecord}
              deleteRecord={deleteRecord}
              filter={filter}
              onFilterChange={setFilter}
            />
          </>
        )}
      </div>

      {/* Page-wide drop overlay */}
      {pageDrag && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-background/70 p-8 backdrop-blur-sm animate-fade-in">
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-primary bg-card px-12 py-10 shadow-xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Upload size={22} />
            </div>
            <p className="text-base font-semibold">Drop to add files to {title}</p>
          </div>
        </div>
      )}
    </div>
  );
}

type Tone = "muted" | "danger" | "warning" | "success";

const TONE_TEXT: Record<Tone, string> = {
  muted: "text-muted-foreground",
  danger: "text-destructive",
  warning: "text-warning",
  success: "text-success",
};

function StatTile({
  icon: Icon,
  label,
  value,
  suffix,
  tone = "muted",
  progress,
  active,
  onClick,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  suffix?: string;
  tone?: Tone;
  progress?: number;
  active: boolean;
  onClick: () => void;
  hint?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={hint ?? `Show ${label.toLowerCase()}`}
      aria-pressed={active}
      className={cn(
        "relative flex flex-col gap-2 overflow-hidden rounded-xl border bg-card px-4 py-3 text-left transition-colors",
        active
          ? "border-primary/50 ring-1 ring-primary/30"
          : "border-border hover:border-foreground/20",
      )}
    >
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Icon size={14} className={TONE_TEXT[tone]} />
        {label}
      </span>
      <span className="font-mono tabular text-2xl font-semibold leading-none tracking-tight">
        {value}
        {suffix && <span className="text-sm font-normal text-muted-foreground">{suffix}</span>}
      </span>
      {progress !== undefined && (
        <span className="absolute inset-x-0 bottom-0 h-1 bg-muted">
          <span
            className="block h-full bg-success transition-[width] duration-300"
            style={{ width: `${progress * 100}%` }}
          />
        </span>
      )}
    </button>
  );
}
