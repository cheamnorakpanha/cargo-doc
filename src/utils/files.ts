export const MAX_FILE_SIZE_BYTES = 30 * 1024 * 1024;

export const ACCEPTED_FILE_TYPES =
  ".pdf,application/pdf,.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel";

export function isPdfFile(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

export function isExcelFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith(".xlsx") || name.endsWith(".xls");
}

/** Returns an error message if the file can't be processed, otherwise null. */
export function getFileError(file: File): string | null {
  if (!isPdfFile(file) && !isExcelFile(file)) {
    return `"${file.name}" is not a supported file (PDF or Excel).`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `"${file.name}" exceeds the 30 MB limit.`;
  }
  return null;
}
