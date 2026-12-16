"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Copy,
  Check,
  FileText,
  Trash2,
  ClipboardList,
  CheckCircle2,
  AlertTriangle,
  MousePointerClick,
} from "lucide-react";
import { ExtractedRecord } from "@/features/parser/types";
import {
  ModuleType,
  getTextFields,
  getCheckFields,
  getFieldValue,
  getFieldState,
  isChecked,
  isWarningOnly,
} from "@/features/parser/fields";
import { NoteInput } from "./NoteInput";
import { buttonClass, cn } from "@/utils/cn";

interface RecordDetailCardProps {
  record: ExtractedRecord | null;
  /** 0-based position within the current (filtered, sorted) table view. */
  position: number;
  total: number;
  moduleType: ModuleType;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  updateRecord: (updated: ExtractedRecord) => void;
  deleteRecord: (id: string) => void;
  copy: (value: string, key: string, label?: string) => void;
  copiedKey: string | null;
}

export function RecordDetailCard({
  record,
  position,
  total,
  moduleType,
  onPrev,
  onNext,
  onClose,
  updateRecord,
  deleteRecord,
  copy,
  copiedKey,
}: RecordDetailCardProps) {
  if (!record) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-card/50 px-4 py-3.5 text-sm text-muted-foreground">
        <MousePointerClick size={18} className="shrink-0 text-primary" />
        <span>
          <span className="font-medium text-foreground">Click a row</span> to
          view it here in full size and copy its values.
          <span className="hidden sm:inline">
            {" "}Then use <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move between rows.
          </span>
        </span>
      </div>
    );
  }

  const fields = getTextFields(moduleType);
  const checks = getCheckFields(moduleType);
  const rowText = fields.map((f) => getFieldValue(record, f.key)).join("\t");
  const rowKey = `detail-${record.id}-row`;

  return (
    <section
      aria-label="Selected record"
      className="surface overflow-hidden shadow-sm animate-slide-down"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-muted/50 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-sm font-semibold whitespace-nowrap">
            Record {position + 1}
            <span className="font-normal text-muted-foreground"> of {total}</span>
          </span>
          {record.isValid ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
              <CheckCircle2 size={12} /> Valid
            </span>
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                record.validationErrors.every(isWarningOnly)
                  ? "bg-warning/10 text-warning"
                  : "bg-destructive/10 text-destructive",
              )}
            >
              <AlertTriangle size={12} />
              {record.validationErrors.length}{" "}
              {record.validationErrors.length === 1 ? "issue" : "issues"}
            </span>
          )}
          {record.sourceFile && (
            <span
              className="hidden sm:inline-flex items-center gap-1 min-w-0 text-xs text-muted-foreground"
              title={record.sourceFile}
            >
              <FileText size={13} className="shrink-0" />
              <span className="truncate">{record.sourceFile}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => copy(rowText, rowKey, "Row")}
            className={buttonClass("secondary", "sm")}
            title="Copy all fields as one tab-separated row (pastes into Excel columns)"
          >
            {copiedKey === rowKey ? (
              <Check size={14} className="text-success" />
            ) : (
              <ClipboardList size={14} />
            )}
            Copy row
          </button>
          <span className="mx-1 h-5 w-px bg-border" />
          <button
            onClick={onPrev}
            disabled={position <= 0}
            className={buttonClass("ghost", "icon")}
            title="Previous row (↑)"
            aria-label="Previous row"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={onNext}
            disabled={position >= total - 1}
            className={buttonClass("ghost", "icon")}
            title="Next row (↓)"
            aria-label="Next row"
          >
            <ChevronRight size={16} />
          </button>
          <button
            onClick={() => deleteRecord(record.id)}
            className={buttonClass("ghost", "icon", "hover:text-destructive hover:bg-destructive/10")}
            title="Delete row"
            aria-label="Delete row"
          >
            <Trash2 size={15} />
          </button>
          <button
            onClick={onClose}
            className={buttonClass("ghost", "icon")}
            title="Close (Esc)"
            aria-label="Close details"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Fields */}
      {/* Wrapping flex with growing tiles fills every row, so no empty cells. */}
      <div className="flex flex-wrap gap-px bg-border">
        {fields.map((field) => {
          const value = getFieldValue(record, field.key);
          const state = getFieldState(record, field);
          const key = `detail-${record.id}-${field.key}`;
          const copied = copiedKey === key;
          const isVin = field.key === "vin";
          return (
            <button
              key={field.key}
              type="button"
              onClick={() => copy(value, key, field.label)}
              disabled={!value}
              title={value ? `Click to copy ${field.label}` : undefined}
              className={cn(
                "group relative flex min-w-0 flex-col items-start gap-1.5 bg-card px-4 py-3.5 text-left transition-colors",
                "enabled:hover:bg-accent disabled:cursor-default",
                isVin ? "grow-2 basis-72" : "grow basis-40",
                state === "error" && "bg-[color-mix(in_srgb,hsl(var(--destructive))_7%,hsl(var(--card)))]",
                state === "warning" && "bg-[color-mix(in_srgb,hsl(var(--warning))_8%,hsl(var(--card)))]",
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-[11px] font-medium uppercase tracking-wider",
                    state === "error"
                      ? "text-destructive"
                      : state === "warning"
                        ? "text-warning"
                        : "text-muted-foreground",
                  )}
                >
                  {field.label}
                  {state === "warning" && " · duplicate"}
                </span>
                {value && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[11px] font-medium transition-opacity",
                      copied
                        ? "text-success opacity-100"
                        : "text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                    )}
                  >
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? "Copied" : "Copy"}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "font-mono tabular text-lg leading-snug break-all select-text",
                  isVin && "text-xl tracking-wide",
                  value ? "font-semibold text-foreground" : "text-muted-foreground/70",
                  state === "error" && !value && "text-destructive font-semibold",
                )}
              >
                {value || (field.required ? "MISSING" : "—")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Verification + note + issues */}
      <div className="flex flex-col gap-3 border-t border-border px-4 py-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {checks.map((c) => {
            const on = isChecked(record[c.key]);
            return (
              <button
                key={c.key}
                onClick={() => updateRecord({ ...record, [c.key]: on ? "" : "Yes" })}
                aria-pressed={on}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                  on
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border",
                    on ? "border-success bg-success text-card" : "border-current",
                  )}
                >
                  {on && <Check size={10} strokeWidth={3.5} />}
                </span>
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-w-0">
          <NoteInput
            value={record.flaggedNote}
            onSave={(v) => updateRecord({ ...record, flaggedNote: v })}
            placeholder="Add a flagged note…"
            className="h-8 border-border bg-background text-sm"
          />
        </div>

        {!record.isValid && (
          <div className="flex flex-wrap gap-1.5">
            {record.validationErrors.map((err) => (
              <span
                key={err}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium",
                  isWarningOnly(err)
                    ? "bg-warning/10 text-warning"
                    : "bg-destructive/10 text-destructive",
                )}
              >
                <AlertTriangle size={11} />
                {err}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-card px-1 font-mono text-[10px] text-foreground">
      {children}
    </kbd>
  );
}
