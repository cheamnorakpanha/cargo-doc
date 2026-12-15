const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const MONTH_INDEX: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(year, month - 1, day);
  return (
    d.getFullYear() === year &&
    d.getMonth() === month - 1 &&
    d.getDate() === day
  );
}

function toShortYear(year: number): string {
  return String(year % 100).padStart(2, "0");
}

function toFullYear(yearNum: number): number {
  return yearNum < 100 ? 2000 + yearNum : yearNum;
}

/**
 * Normalizes a date string into `D-MMM-YY` format (e.g. `5-Feb-26`).
 * Returns the trimmed input unchanged if it cannot be parsed.
 */
export function formatDateShort(raw: string): string {
  const input = raw.trim();
  if (!input) return "";

  // 1. ISO: YYYY-MM-DD / YYYY/MM/DD
  const isoMatch = input.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return `${day}-${MONTHS[month - 1]}-${toShortYear(year)}`;
    }
  }

  // 2. Named month: DD-MMM-YYYY or D-MMM-YY (e.g. "08-Dec-2026", "5 Feb 26")
  const textMonthMatch = input.match(
    /^(\d{1,2})[-/.\s]+([a-zA-Z]{3,4})[-/.\s]+(\d{2}|\d{4})$/
  );
  if (textMonthMatch) {
    const day = Number(textMonthMatch[1]);
    const month = MONTH_INDEX[textMonthMatch[2].toLowerCase()];
    const year = toFullYear(Number(textMonthMatch[3]));
    if (month && isValidCalendarDate(year, month, day)) {
      return `${day}-${MONTHS[month - 1]}-${toShortYear(year)}`;
    }
  }

  // 3. Numeric: DD/MM/YYYY or MM/DD/YYYY (supports 2- or 4-digit year)
  const numericMatch = input.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (numericMatch) {
    const first = Number(numericMatch[1]);
    const second = Number(numericMatch[2]);
    const year = toFullYear(Number(numericMatch[3]));

    let day = first;
    let month = second;
    if (second > 12 && first <= 12) {
      month = first;
      day = second;
    }

    if (isValidCalendarDate(year, month, day)) {
      return `${day}-${MONTHS[month - 1]}-${toShortYear(year)}`;
    }
  }

  // 4. Fallback via native Date.parse for other valid date strings with separators
  if (/[-/.\s,]/.test(input)) {
    const parsed = Date.parse(input);
    if (!isNaN(parsed)) {
      const d = new Date(parsed);
      return `${d.getDate()}-${MONTHS[d.getMonth()]}-${toShortYear(d.getFullYear())}`;
    }
  }

  return input;
}
