import { ExtractedRecord } from "./types";
import { VALIDATION } from "./validation";
import { formatDateShort } from "@/utils/date";

export type ModuleType = "export" | "import";

export type TextFieldKey =
  | "date"
  | "exportNumber"
  | "bargeNumber"
  | "vin"
  | "power"
  | "year"
  | "amount";

export type CheckFieldKey = "firstCheck" | "secondCheck" | "thirdCheck";

export interface TextField {
  key: TextFieldKey;
  label: string;
  /** Validation errors that mark this field as wrong. */
  errors: string[];
  /** Validation errors that mark this field as suspicious (not wrong). */
  warnings: string[];
  /** Shown for an empty value: required fields say MISSING. */
  required: boolean;
}

const BASE_FIELDS: TextField[] = [
  {
    key: "date",
    label: "Date",
    errors: [VALIDATION.MISSING_DATE, VALIDATION.INVALID_DATE],
    warnings: [],
    required: true,
  },
  {
    key: "exportNumber",
    label: "Invoice No",
    errors: [VALIDATION.MISSING_EXPORT_NUMBER],
    warnings: [],
    required: true,
  },
  {
    key: "bargeNumber",
    label: "Barge Number",
    errors: [],
    warnings: [],
    required: false,
  },
  {
    key: "vin",
    label: "VIN",
    errors: [VALIDATION.MISSING_VIN, VALIDATION.INVALID_VIN_LENGTH],
    warnings: [VALIDATION.DUPLICATE_VIN],
    required: true,
  },
];

const IMPORT_FIELDS: TextField[] = [
  { key: "power", label: "Power", errors: [], warnings: [], required: false },
  { key: "year", label: "Year", errors: [], warnings: [], required: false },
  { key: "amount", label: "Amount", errors: [], warnings: [], required: false },
];

export function getTextFields(moduleType: ModuleType): TextField[] {
  return moduleType === "import" ? [...BASE_FIELDS, ...IMPORT_FIELDS] : BASE_FIELDS;
}

export function getCheckFields(
  moduleType: ModuleType,
): { key: CheckFieldKey; label: string; short: string }[] {
  const checks: { key: CheckFieldKey; label: string; short: string }[] = [
    { key: "firstCheck", label: "First check", short: "1st" },
    { key: "secondCheck", label: "Second check", short: "2nd" },
  ];
  if (moduleType === "import") {
    checks.push({ key: "thirdCheck", label: "Third check", short: "3rd" });
  }
  return checks;
}

/** Display value of a text field (dates are shown in their short form). */
export function getFieldValue(record: ExtractedRecord, key: TextFieldKey): string {
  const raw = record[key] ?? "";
  return key === "date" ? formatDateShort(raw) : raw;
}

export function isChecked(value: string | undefined): boolean {
  return value === "Yes" || value === "true" || value === "✓";
}

export type FieldState = "ok" | "warning" | "error";

export function getFieldState(record: ExtractedRecord, field: TextField): FieldState {
  if (field.errors.some((e) => record.validationErrors.includes(e))) return "error";
  if (field.warnings.some((e) => record.validationErrors.includes(e))) return "warning";
  return "ok";
}

export function isWarningOnly(error: string): boolean {
  return error === VALIDATION.DUPLICATE_VIN;
}

/** True when every verification checkbox of the module is ticked. */
export function isFullyChecked(record: ExtractedRecord, moduleType: ModuleType): boolean {
  return getCheckFields(moduleType).every((c) => isChecked(record[c.key]));
}
