import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import { ExtractedRecord } from "@/features/parser/types";
import { validateRecord, VALIDATION } from "@/features/parser/validation";
import { formatDateShort } from "@/utils/date";
import { createId } from "@/utils/id";
import { getFileError, isExcelFile } from "@/utils/files";
import { openPdf, extractTextFromPdf, renderPageToImage } from "@/utils/pdf";
import { BaseOCRProvider } from "@/features/ocr/BaseOCRProvider";
import { OCRProviderFactory } from "@/features/ocr/OCRProviderFactory";
import { ParserFactory } from "@/features/parser/ParserFactory";

export interface ProgressState {
  current: number;
  total: number;
  successCount: number;
  failedCount: number;
}

interface RecordsState {
  records: ExtractedRecord[];
  // Snapshots taken before destructive actions (delete / clear), for undo.
  history: ExtractedRecord[][];
}

const MAX_UNDO_STEPS = 20;

const pushHistory = (prev: RecordsState) =>
  [...prev.history, prev.records].slice(-MAX_UNDO_STEPS);

const str = (value: unknown): string =>
  value === undefined || value === null ? "" : String(value).trim();

/** Coerces anything loaded from storage/Excel into a well-formed record. */
function normalizeRecord(raw: Partial<Record<keyof ExtractedRecord, unknown>>): ExtractedRecord {
  const base = {
    id: str(raw.id) || createId(),
    sourceFile: str(raw.sourceFile),
    date: formatDateShort(str(raw.date)),
    exportNumber: str(raw.exportNumber),
    bargeNumber: str(raw.bargeNumber),
    vin: str(raw.vin).toUpperCase(),
    power: str(raw.power),
    year: str(raw.year),
    amount: str(raw.amount),
    firstCheck: str(raw.firstCheck),
    secondCheck: str(raw.secondCheck),
    thirdCheck: str(raw.thirdCheck),
    flaggedNote: str(raw.flaggedNote),
  };
  return { ...base, ...validateRecord(base) };
}

function loadRecords(storageKey: string): ExtractedRecord[] {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
      .map((r) => {
        const rec = normalizeRecord(r);
        // Older versions could save duplicate ids (same file imported twice).
        if (seen.has(rec.id)) rec.id = createId();
        seen.add(rec.id);
        return rec;
      });
  } catch (e) {
    console.error("Failed to load saved records", e);
    return [];
  }
}

async function parseExcel(file: File): Promise<ExtractedRecord[]> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error("Workbook has no sheets");

  // raw: false → cells come back as displayed text (dates stay dates, numbers
  // don't turn into numeric types that break string handling).
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[sheetName],
    { raw: false, defval: "" }
  );

  return rows
    .map((row) =>
      normalizeRecord({
        sourceFile: str(row["Source PDF"]) || file.name,
        date: row["Date"],
        exportNumber: str(row["Export Number"]) || str(row["Invoice No"]),
        bargeNumber: row["Barge Number"],
        vin: row["VIN"],
        power: row["Power"],
        year: row["Year"],
        amount: row["Amount"],
        firstCheck: row["First Check"],
        secondCheck: row["Second Check"],
        thirdCheck: row["Third Check"],
        flaggedNote: row["Flagged Note"],
      })
    )
    .filter((rec) => rec.vin || rec.exportNumber || rec.date);
}

export function useFilePipeline(moduleType: "export" | "import") {
  const storageKey = `cargodoc_records_${moduleType}`;
  const [state, setState] = useState<RecordsState>({ records: [], history: [] });
  const { records, history } = state;
  const [isLoaded, setIsLoaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const processingRef = useRef(false);
  const storageWarnedRef = useRef(false);
  const [currentFileName, setCurrentFileName] = useState("");
  const [progress, setProgress] = useState<ProgressState>({
    current: 0,
    total: 0,
    successCount: 0,
    failedCount: 0,
  });

  // Load from local storage on mount
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ records: loadRecords(storageKey), history: [] });
    setIsLoaded(true);
  }, [storageKey]);

  // Save to local storage on changes
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
      storageWarnedRef.current = false;
    } catch (e) {
      console.error("Failed to save records", e);
      if (!storageWarnedRef.current) {
        storageWarnedRef.current = true;
        toast.error(
          "Browser storage is full: records are kept in this tab but won't survive a refresh. Export them to Excel."
        );
      }
    }
  }, [records, storageKey, isLoaded]);

  // Clear all data (undoable)
  const clearRecords = useCallback(() => {
    setState((prev) =>
      prev.records.length === 0
        ? prev
        : { records: [], history: pushHistory(prev) }
    );
  }, []);

  // Update a single record (for inline editing)
  const updateRecord = useCallback((updated: ExtractedRecord) => {
    setState((prev) => ({
      ...prev,
      records: prev.records.map((rec) => (rec.id === updated.id ? updated : rec)),
    }));
  }, []);

  // Delete a single record (undoable)
  const deleteRecord = useCallback((id: string) => {
    setState((prev) => {
      if (!prev.records.some((rec) => rec.id === id)) return prev;
      return {
        records: prev.records.filter((rec) => rec.id !== id),
        history: pushHistory(prev),
      };
    });
  }, []);

  // Undo last delete / clear
  const undoDelete = useCallback(() => {
    setState((prev) => {
      if (prev.history.length === 0) return prev;
      return {
        records: prev.history[prev.history.length - 1],
        history: prev.history.slice(0, -1),
      };
    });
  }, []);

  const appendRecords = useCallback((newRecords: ExtractedRecord[]) => {
    if (newRecords.length === 0) return;
    setState((prev) => ({ ...prev, records: [...prev.records, ...newRecords] }));
  }, []);

  // Sequential file processing pipeline
  const processFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0 || processingRef.current) return;
      processingRef.current = true;
      setIsProcessing(true);

      const total = files.length;
      let successCount = 0;
      let failedCount = 0;

      setProgress({ current: 0, total, successCount: 0, failedCount: 0 });

      let ocrProvider: BaseOCRProvider | null = null;

      try {
        for (let i = 0; i < total; i++) {
          const file = files[i];
          setCurrentFileName(file.name);
          setProgress((prev) => ({ ...prev, current: i + 1 }));

          try {
            const fileError = getFileError(file);
            if (fileError) throw new Error(fileError);

            let parsedRecords: ExtractedRecord[];

            if (isExcelFile(file)) {
              parsedRecords = await parseExcel(file);
            } else {
              const { pdf, close } = await openPdf(file);
              try {
                // Direct PDF text layer extraction
                const extraction = await extractTextFromPdf(pdf);
                let text = extraction.text;

                // Fallback to local Tesseract.js OCR if the text layer is missing/empty
                if (extraction.isOcrRequired) {
                  if (!ocrProvider) {
                    ocrProvider = OCRProviderFactory.getProvider("tesseract");
                  }

                  let ocrText = "";
                  for (let pageNum = 1; pageNum <= extraction.pageCount; pageNum++) {
                    setCurrentFileName(
                      `${file.name} (OCR page ${pageNum}/${extraction.pageCount})`
                    );
                    const imageBlob = await renderPageToImage(pdf, pageNum);
                    const pageOcrText = await ocrProvider.parseImage(imageBlob);
                    ocrText += `--- Page ${pageNum} (OCR) ---\n${pageOcrText}\n\n`;
                  }
                  text = ocrText;
                }

                parsedRecords = ParserFactory.getParser(moduleType).parse(text, file.name);
              } finally {
                await close();
              }
            }

            // Save each file's results as soon as they're ready, so a later
            // failure (or leaving the page) doesn't discard earlier work.
            appendRecords(parsedRecords);
            successCount++;
          } catch (error) {
            console.error(`Error processing file ${file.name}:`, error);
            const message = error instanceof Error ? error.message : String(error);
            toast.error(`Error processing ${file.name}: ${message || "Unknown error"}`);
            failedCount++;
          }

          setProgress((prev) => ({ ...prev, successCount, failedCount }));
        }
      } finally {
        await ocrProvider?.terminate?.();
        processingRef.current = false;
        setIsProcessing(false);
        setCurrentFileName("");
      }
    },
    [moduleType, appendRecords]
  );

  // Dynamic Validation Engine (calculates errors reactively, e.g., duplicate VINs)
  const validatedRecords = useMemo(() => {
    // Count VIN occurrences across the entire table
    const vinCounts = new Map<string, number>();
    records.forEach((rec) => {
      const normalized = rec.vin?.trim().toUpperCase();
      if (normalized) {
        vinCounts.set(normalized, (vinCounts.get(normalized) || 0) + 1);
      }
    });

    return records.map((rec) => {
      const errors = rec.validationErrors.filter((e) => e !== VALIDATION.DUPLICATE_VIN);

      const normalized = rec.vin?.trim().toUpperCase();
      if (normalized && (vinCounts.get(normalized) || 0) > 1) {
        errors.push(VALIDATION.DUPLICATE_VIN);
      }

      return {
        ...rec,
        validationErrors: errors,
        isValid: errors.length === 0,
      };
    });
  }, [records]);

  return {
    records: validatedRecords,
    isLoaded,
    isProcessing,
    currentFileName,
    progress,
    clearRecords,
    updateRecord,
    deleteRecord,
    undoDelete,
    canUndo: history.length > 0,
    processFiles,
  };
}
