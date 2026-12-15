import { ExtractedRecord } from "./types";
import { formatDateShort } from "@/utils/date";

export const VALIDATION = {
  MISSING_VIN: "Missing VIN",
  INVALID_VIN_LENGTH: "Invalid VIN length",
  DUPLICATE_VIN: "Duplicate VIN",
  MISSING_EXPORT_NUMBER: "Missing Export Number",
  MISSING_DATE: "Missing Date",
  INVALID_DATE: "Invalid Date format",
} as const;

// Canonical output of formatDateShort, e.g. "5-Feb-26"
const SHORT_DATE_REGEX = /^\d{1,2}-[A-Z][a-z]{2}-\d{2}$/;

/**
 * Static validation for a single record (duplicate-VIN checks happen across
 * the whole table in useFilePipeline).
 */
export function validateRecord(
  record: Pick<ExtractedRecord, "vin" | "exportNumber" | "date">
): { isValid: boolean; validationErrors: string[] } {
  const errors: string[] = [];

  if (!record.vin) {
    errors.push(VALIDATION.MISSING_VIN);
  } else if (record.vin.length < 5) {
    errors.push(VALIDATION.INVALID_VIN_LENGTH);
  }

  if (!record.exportNumber) {
    errors.push(VALIDATION.MISSING_EXPORT_NUMBER);
  }

  if (!record.date) {
    errors.push(VALIDATION.MISSING_DATE);
  } else if (!SHORT_DATE_REGEX.test(formatDateShort(record.date))) {
    // formatDateShort returns its input unchanged when it can't parse it.
    errors.push(VALIDATION.INVALID_DATE);
  }

  return {
    isValid: errors.length === 0,
    validationErrors: errors,
  };
}
