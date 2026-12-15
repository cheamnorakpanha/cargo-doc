"use client";

import React from "react";
import { useFilePipeline } from "@/hooks/useFilePipeline";
import { FileDropzone } from "@/components/FileDropzone";
import { DataTable } from "@/components/DataTable";
import { ACCEPTED_FILE_TYPES, getFileError } from "@/utils/files";
import { toast } from "react-hot-toast";
import {
  ArrowUpRight,
  Loader2,
  CheckCircle2,
  XCircle,
  FileCheck2,
} from "lucide-react";

export default function ExportModule() {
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
  } = useFilePipeline("export");

  const handleFilesSelected = (files: File[]) => {
    processFiles(files);
  };

  const handleAddMoreFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    // Reset so selecting the same file again still fires onChange.
    e.target.value = "";
    const valid = files.filter((file) => {
      const error = getFileError(file);
      if (error) toast.error(error);
      return !error;
    });
    if (valid.length > 0) handleFilesSelected(valid);
  };

  return (
    <div className="w-full flex flex-col h-full py-4 space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 text-primary flex items-center justify-center rounded-xl">
            <ArrowUpRight size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Export Module
            </h1>
            <p className="text-xs text-muted-foreground">
              Extract and verify shipping data from Export logistics documents.
            </p>
          </div>
        </div>
      </div>

      {/* Upload Zone (Show if no records and not processing) */}
      {isLoaded && !isProcessing && records.length === 0 && (
        <div className="flex-1 flex flex-col justify-center py-12">
          <FileDropzone onFilesSelected={handleFilesSelected} />
        </div>
      )}

      {/* Processing Loader Overlay */}
      {isProcessing && (
        <div className="grow flex flex-col items-center justify-center py-16 max-w-xl mx-auto w-full">
          <div className="glass-panel w-full rounded-2xl p-8 shadow-lg flex flex-col items-center text-center space-y-6 animate-pulse">
            <div className="relative flex items-center justify-center">
              <Loader2 className="text-primary animate-spin" size={40} />
              <span className="absolute text-xs font-bold text-primary">
                {progress.total > 0
                  ? Math.round((progress.current / progress.total) * 100)
                  : 0}
                %
              </span>
            </div>

            <div className="space-y-1.5 w-full">
              <h3 className="font-bold text-base text-foreground">
                Processing Documents
              </h3>
              <p className="text-xs text-muted-foreground truncate px-4">
                Parsing:{" "}
                <span className="font-mono font-medium text-foreground">
                  {currentFileName}
                </span>
              </p>
            </div>

            {/* Progress stats */}
            <div className="grid grid-cols-3 gap-2 w-full pt-2 text-xs font-semibold">
              <div className="bg-secondary/40 p-2.5 rounded-xl border border-border/40">
                <span className="text-[10px] text-muted-foreground block uppercase">
                  Completed
                </span>
                <span className="text-foreground font-mono">
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="bg-emerald-500/5 text-emerald-500 p-2.5 rounded-xl border border-emerald-500/10 flex flex-col items-center justify-center">
                <span className="text-[10px] text-muted-foreground block uppercase">
                  Success
                </span>
                <span className="font-mono flex items-center gap-1">
                  <CheckCircle2 size={12} /> {progress.successCount}
                </span>
              </div>
              <div className="bg-red-500/5 text-red-500 p-2.5 rounded-xl border border-red-500/10 flex flex-col items-center justify-center">
                <span className="text-[10px] text-muted-foreground block uppercase">
                  Failed
                </span>
                <span className="font-mono flex items-center gap-1">
                  <XCircle size={12} /> {progress.failedCount}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main interactive table */}
      {!isProcessing && records.length > 0 && (
        <div className="flex-1 flex flex-col">
          {/* Quick upload-more drop zone (smaller version or simple inputs can be used, but since we have a table, letting them clear is clean, or we can provide a small upload button) */}
          <div className="flex justify-end mb-2">
            <label className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary hover:bg-secondary/80 text-foreground border border-border text-xs font-semibold rounded-lg shadow-sm cursor-pointer transition-all">
              <FileCheck2 size={14} /> Add More Files
              <input
                type="file"
                multiple
                accept={ACCEPTED_FILE_TYPES}
                onChange={handleAddMoreFiles}
                className="hidden"
              />
            </label>
          </div>

          <DataTable
            data={records}
            moduleType="export"
            updateRecord={updateRecord}
            deleteRecord={deleteRecord}
            undoDelete={undoDelete}
            canUndo={canUndo}
            clearRecords={clearRecords}
          />
        </div>
      )}
    </div>
  );
}
