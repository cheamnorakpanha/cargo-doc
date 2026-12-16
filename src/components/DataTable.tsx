"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  ColumnDef,
  flexRender,
  SortingState,
} from "@tanstack/react-table";
import {
  ArrowUp,
  ArrowDown,
  ChevronsUpDown,
  Trash2,
  Search,
  FileSpreadsheet,
  FileJson,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { ExtractedRecord } from "@/features/parser/types";
import {
  ModuleType,
  TextField,
  getTextFields,
  getCheckFields,
  getFieldValue,
  getFieldState,
  isChecked,
  isWarningOnly,
  isFullyChecked,
} from "@/features/parser/fields";
import { exportToExcel, exportToJSON } from "@/utils/exportRecords";
import { useCopy } from "@/hooks/useCopy";
import { NoteInput } from "./NoteInput";
import { RecordDetailCard } from "./RecordDetailCard";
import { buttonClass, cn } from "@/utils/cn";

export type RecordFilter = "all" | "issues" | "unchecked";

interface DataTableProps {
  data: ExtractedRecord[];
  moduleType: ModuleType;
  updateRecord: (updated: ExtractedRecord) => void;
  deleteRecord: (id: string) => void;
  filter: RecordFilter;
  onFilterChange: (filter: RecordFilter) => void;
}

const PAGE_SIZES = [10, 20, 55, 100];

export function DataTable({
  data,
  moduleType,
  updateRecord,
  deleteRecord,
  filter,
  onFilterChange,
}: DataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [showSourceFile, setShowSourceFile] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { copy, copiedKey } = useCopy();
  const rowRefs = useRef(new Map<string, HTMLTableRowElement>());

  const filterCounts = useMemo(
    () => ({
      all: data.length,
      issues: data.filter((r) => !r.isValid).length,
      unchecked: data.filter((r) => !isFullyChecked(r, moduleType)).length,
    }),
    [data, moduleType],
  );

  const filteredData = useMemo(() => {
    if (filter === "issues") return data.filter((r) => !r.isValid);
    if (filter === "unchecked") return data.filter((r) => !isFullyChecked(r, moduleType));
    return data;
  }, [data, filter, moduleType]);

  const columns = useMemo<ColumnDef<ExtractedRecord>[]>(() => {
    const textColumn = (field: TextField): ColumnDef<ExtractedRecord> => ({
      id: field.key,
      accessorFn: (rec) => getFieldValue(rec, field.key),
      header: field.label,
      enableSorting: true,
      cell: ({ row }) => (
        <CopyCell
          record={row.original}
          field={field}
          copy={copy}
          copied={copiedKey === `${row.original.id}-${field.key}`}
        />
      ),
    });

    const cols: ColumnDef<ExtractedRecord>[] = [
      {
        id: "no",
        header: "#",
        enableSorting: false,
        cell: (info) => (
          <span className="font-mono tabular text-xs text-muted-foreground">
            {info.row.index + 1}
          </span>
        ),
      },
      {
        id: "status",
        header: "",
        enableSorting: false,
        cell: ({ row }) => <StatusDot record={row.original} />,
      },
      ...getTextFields(moduleType).map(textColumn),
      ...getCheckFields(moduleType).map(
        (check): ColumnDef<ExtractedRecord> => ({
          id: check.key,
          header: check.short,
          enableSorting: false,
          meta: { align: "center", title: check.label },
          cell: ({ row }) => {
            const on = isChecked(row.original[check.key]);
            return (
              <div className="flex justify-center">
                <input
                  type="checkbox"
                  checked={on}
                  aria-label={`${check.label} for row ${row.index + 1}`}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    updateRecord({
                      ...row.original,
                      [check.key]: e.target.checked ? "Yes" : "",
                    })
                  }
                  className="h-4 w-4 cursor-pointer rounded accent-primary"
                />
              </div>
            );
          },
        }),
      ),
      {
        id: "flaggedNote",
        accessorKey: "flaggedNote",
        header: "Note",
        enableSorting: false,
        cell: ({ row }) => (
          <NoteInput
            value={row.original.flaggedNote}
            onSave={(v) => updateRecord({ ...row.original, flaggedNote: v })}
            className="min-w-[140px]"
          />
        ),
      },
    ];

    if (showSourceFile) {
      cols.push({
        id: "sourceFile",
        accessorKey: "sourceFile",
        header: "Source",
        enableSorting: true,
        cell: ({ getValue }) => (
          <span
            className="flex max-w-[160px] items-center gap-1.5 text-xs text-muted-foreground"
            title={getValue<string>()}
          >
            <FileText size={13} className="shrink-0" />
            <span className="truncate">{getValue<string>()}</span>
          </span>
        ),
      });
    }

    cols.push({
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            deleteRecord(row.original.id);
          }}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 hover:bg-destructive/10 hover:text-destructive"
          title="Delete row"
          aria-label={`Delete row ${row.index + 1}`}
        >
          <Trash2 size={14} />
        </button>
      ),
    });

    return cols;
  }, [moduleType, updateRecord, deleteRecord, showSourceFile, copy, copiedKey]);

  // Persist pageSize per module in localStorage
  const pageSizeKey = `cargodoc_pageSize_${moduleType}`;
  const [pagination, setPagination] = useState(() => {
    let pageSize = 10;
    if (typeof window !== "undefined") {
      const saved = Number(localStorage.getItem(pageSizeKey));
      if (PAGE_SIZES.includes(saved)) pageSize = saved;
    }
    return { pageIndex: 0, pageSize };
  });

  const handlePageSizeChange = (size: number) => {
    try {
      localStorage.setItem(pageSizeKey, String(size));
    } catch {
      // Storage full/blocked: page size just won't persist.
    }
    setPagination({ pageIndex: 0, pageSize: size });
  };

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredData,
    columns,
    getRowId: (row) => row.id,
    state: { sorting, globalFilter, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Data changes on every checkbox/note edit; don't jump back to page 1 each time.
    autoResetPageIndex: false,
  });

  // Keep the page index in range when rows are deleted or filtered away.
  const pageCount = table.getPageCount();
  useEffect(() => {
    if (pagination.pageIndex > 0 && pagination.pageIndex >= pageCount) {
      setPagination((p) => ({ ...p, pageIndex: Math.max(0, pageCount - 1) }));
    }
  }, [pageCount, pagination.pageIndex]);

  // Every row matching search/filter/sort, across all pages.
  const allRows = table.getPrePaginationRowModel().rows;
  const position = selectedId ? allRows.findIndex((r) => r.id === selectedId) : -1;
  const selected = position >= 0 ? allRows[position].original : null;

  // Drop the selection if its row was deleted or filtered out.
  useEffect(() => {
    if (selectedId && position < 0) {
      setSelectedId(null);
    }
  }, [selectedId, position]);

  const selectAt = useCallback(
    (index: number) => {
      const row = allRows[index];
      if (!row) return;
      setSelectedId(row.id);
      // Follow the selection onto another page.
      const page = Math.floor(index / pagination.pageSize);
      if (page !== pagination.pageIndex) {
        setPagination((p) => ({ ...p, pageIndex: page }));
      }
    },
    [allRows, pagination.pageSize, pagination.pageIndex],
  );

  // Keep the selected row visible inside the scrolling table.
  useEffect(() => {
    if (!selectedId) return;
    rowRefs.current.get(selectedId)?.scrollIntoView({ block: "nearest" });
  }, [selectedId, pagination.pageIndex]);

  // Arrow keys move the selection; Escape clears it. Ignored while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;

      // Only once a row is selected, so arrows still scroll the page otherwise.
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && position >= 0) {
        e.preventDefault();
        const delta = e.key === "ArrowDown" ? 1 : -1;
        selectAt(Math.min(allRows.length - 1, Math.max(0, position + delta)));
      } else if (e.key === "Escape" && selectedId) {
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [allRows.length, position, selectAt, selectedId]);

  const handleExport = async (kind: "excel" | "json") => {
    const rows = allRows.map((r) => r.original);
    if (rows.length === 0) {
      toast.error("No records match the current search.");
      return;
    }
    try {
      if (kind === "excel") await exportToExcel(rows, moduleType, showSourceFile);
      else exportToJSON(rows, moduleType);
    } catch (e) {
      console.error(e);
      toast.error("Export failed.");
    }
  };

  const pageRows = table.getRowModel().rows;
  const firstShown = allRows.length === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const lastShown = Math.min(allRows.length, (pagination.pageIndex + 1) * pagination.pageSize);

  return (
    <div className="flex flex-col gap-4">
      {/* Detail card for the selected row, above the table */}
      <RecordDetailCard
        record={selected}
        position={position}
        total={allRows.length}
        moduleType={moduleType}
        onPrev={() => selectAt(position - 1)}
        onNext={() => selectAt(position + 1)}
        onClose={() => setSelectedId(null)}
        updateRecord={updateRecord}
        deleteRecord={deleteRecord}
        copy={copy}
        copiedKey={copiedKey}
      />

      <div className="surface overflow-hidden shadow-sm">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
          <div
            role="tablist"
            aria-label="Filter records"
            className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5"
          >
            {(
              [
                ["all", "All"],
                ["issues", "Issues"],
                ["unchecked", "Unchecked"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={filter === id}
                onClick={() => {
                  onFilterChange(id);
                  setPagination((p) => ({ ...p, pageIndex: 0 }));
                }}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                  filter === id
                    ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
                <span
                  className={cn(
                    "font-mono tabular text-[10px]",
                    id === "issues" && filterCounts.issues > 0
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  {filterCounts[id]}
                </span>
              </button>
            ))}
          </div>

          <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              size={15}
            />
            <input
              type="search"
              placeholder="Search VIN, invoice, barge…"
              value={globalFilter}
              onChange={(e) => {
                setGlobalFilter(e.target.value);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setGlobalFilter("");
              }}
              className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-7 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary [&::-webkit-search-cancel-button]:hidden"
            />
            {globalFilter && (
              <button
                onClick={() => setGlobalFilter("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <label className="mr-1 hidden cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground sm:inline-flex">
              <input
                type="checkbox"
                checked={showSourceFile}
                onChange={(e) => setShowSourceFile(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              Source column
            </label>
            <button
              onClick={() => handleExport("excel")}
              className={buttonClass("secondary", "sm")}
              title="Download the rows matching the current filter and search"
            >
              <FileSpreadsheet size={14} className="text-success" /> Excel
            </button>
            <button
              onClick={() => handleExport("json")}
              className={buttonClass("secondary", "sm")}
              title="Download the rows matching the current filter and search"
            >
              <FileJson size={14} className="text-primary" /> JSON
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="max-h-[min(640px,70vh)] w-full overflow-auto scroll-thin">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur supports-[backdrop-filter]:bg-muted/80">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-border">
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta as
                      | { align?: string; title?: string }
                      | undefined;
                    const sortable = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    const label = flexRender(header.column.columnDef.header, header.getContext());
                    return (
                      <th
                        key={header.id}
                        title={meta?.title}
                        aria-sort={
                          sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined
                        }
                        className={cn(
                          "h-9 whitespace-nowrap px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground select-none",
                          meta?.align === "center" && "text-center",
                        )}
                      >
                        {sortable ? (
                          <button
                            onClick={header.column.getToggleSortingHandler()}
                            className="-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 uppercase hover:text-foreground"
                          >
                            {label}
                            {sorted === "asc" ? (
                              <ArrowUp size={12} className="text-primary" />
                            ) : sorted === "desc" ? (
                              <ArrowDown size={12} className="text-primary" />
                            ) : (
                              <ChevronsUpDown size={12} className="opacity-50" />
                            )}
                          </button>
                        ) : (
                          label
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {pageRows.length === 0 && (
                <tr>
                  <td
                    colSpan={table.getVisibleLeafColumns().length}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    No records match this {globalFilter ? "search" : "filter"}.
                  </td>
                </tr>
              )}
              {pageRows.map((row) => {
                const isSelected = row.id === selectedId;
                return (
                  <tr
                    key={row.id}
                    ref={(el) => {
                      if (el) rowRefs.current.set(row.id, el);
                      else rowRefs.current.delete(row.id);
                    }}
                    onClick={() => setSelectedId(row.id)}
                    aria-selected={isSelected}
                    className={cn(
                      "group/row cursor-pointer border-b border-border/70 transition-colors last:border-b-0",
                      isSelected
                        ? "bg-primary/8 hover:bg-primary/10 shadow-[inset_3px_0_0_hsl(var(--primary))]"
                        : "hover:bg-accent/60",
                    )}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as { align?: string } | undefined;
                      return (
                        <td
                          key={cell.id}
                          className={cn(
                            "h-11 px-3 align-middle",
                            meta?.align === "center" && "text-center",
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>Rows per page</span>
            <select
              value={pagination.pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="h-7 rounded-md border border-input bg-card px-1.5 text-foreground outline-none focus:border-primary"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono tabular">
              {firstShown}–{lastShown} of {allRows.length}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className={buttonClass("ghost", "icon", "h-7 w-7")}
                aria-label="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className={buttonClass("ghost", "icon", "h-7 w-7")}
                aria-label="Next page"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusDot({ record }: { record: ExtractedRecord }) {
  if (record.isValid) {
    return (
      <span title="Valid" className="flex justify-center text-success">
        <CheckCircle2 size={15} />
      </span>
    );
  }
  const warningOnly = record.validationErrors.every(isWarningOnly);
  return (
    <span
      title={record.validationErrors.join("\n")}
      className={cn("flex justify-center", warningOnly ? "text-warning" : "text-destructive")}
    >
      <AlertTriangle size={15} />
    </span>
  );
}

function CopyCell({
  record,
  field,
  copy,
  copied,
}: {
  record: ExtractedRecord;
  field: TextField;
  copy: (value: string, key: string, label?: string) => void;
  copied: boolean;
}) {
  const value = getFieldValue(record, field.key);
  const state = getFieldState(record, field);
  const key = `${record.id}-${field.key}`;

  return (
    <div
      className={cn(
        "group/cell -mx-1.5 flex items-center justify-between gap-1 rounded-md px-1.5 py-0.5",
        state === "error" && "bg-destructive/10 text-destructive",
        state === "warning" && "bg-warning/10 text-warning",
      )}
      onDoubleClick={() => copy(value, key, field.label)}
      title={
        state === "warning"
          ? "Duplicate VIN. Double-click to copy"
          : value
            ? "Double-click to copy"
            : undefined
      }
    >
      <span
        className={cn(
          "whitespace-nowrap font-mono tabular text-[13px]",
          !value && (field.required ? "font-semibold" : "text-muted-foreground/60"),
        )}
      >
        {value || (field.required ? "MISSING" : "—")}
      </span>
      {value && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            copy(value, key, field.label);
          }}
          className={cn(
            "shrink-0 rounded p-1 transition-opacity hover:bg-accent hover:text-primary focus-visible:opacity-100",
            copied ? "text-success opacity-100" : "opacity-0 group-hover/cell:opacity-100",
          )}
          aria-label={`Copy ${field.label}`}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
      )}
    </div>
  );
}
