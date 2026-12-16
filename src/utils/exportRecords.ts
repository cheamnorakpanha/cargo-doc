import { ExtractedRecord } from "@/features/parser/types";
import { formatDateShort } from "@/utils/date";
import type { ModuleType } from "@/features/parser/fields";

function todayStamp() {
  const today = new Date();
  return `${String(today.getDate()).padStart(2, "0")}-${String(today.getMonth() + 1).padStart(2, "0")}-${today.getFullYear()}`;
}

export async function exportToExcel(
  records: ExtractedRecord[],
  moduleType: ModuleType,
  includeSource: boolean,
) {
  const rows = records.map((rec, i) => {
    const formatted: Record<string, string | number> = {
      No: i + 1,
      Date: formatDateShort(rec.date),
      "Export Number": rec.exportNumber,
      "Barge Number": rec.bargeNumber,
      VIN: rec.vin,
    };

    if (moduleType === "import") {
      formatted["Power"] = rec.power || "";
      formatted["Year"] = rec.year || "";
      formatted["Amount"] = rec.amount || "";
    }

    formatted["First Check"] = rec.firstCheck;
    formatted["Second Check"] = rec.secondCheck;

    if (moduleType === "import") {
      formatted["Third Check"] = rec.thirdCheck || "";
    }

    formatted["Flagged Note"] = rec.flaggedNote;

    if (includeSource) {
      formatted["Source PDF"] = rec.sourceFile;
    }

    return formatted;
  });

  const XLSX = await import("xlsx");
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Records");

  // Fit column widths to their content.
  const maxLens = Object.keys(rows[0] || {}).map((key) =>
    Math.max(key.length, ...rows.map((r) => String(r[key] ?? "").length)),
  );
  worksheet["!cols"] = maxLens.map((len) => ({ wch: len + 3 }));

  XLSX.writeFile(workbook, `CargoDoc_${moduleType}_${todayStamp()}.xlsx`);
}

export function exportToJSON(records: ExtractedRecord[], moduleType: ModuleType) {
  const rows = records.map((rec, i) => {
    const formatted: Record<string, string | number> = {
      no: i + 1,
      date: formatDateShort(rec.date),
      exportNumber: rec.exportNumber,
      bargeNumber: rec.bargeNumber,
      vin: rec.vin,
    };

    if (moduleType === "import") {
      formatted.power = rec.power || "";
      formatted.year = rec.year || "";
      formatted.amount = rec.amount || "";
    }

    formatted.firstCheck = rec.firstCheck;
    formatted.secondCheck = rec.secondCheck;

    if (moduleType === "import") {
      formatted.thirdCheck = rec.thirdCheck || "";
    }

    formatted.flaggedNote = rec.flaggedNote;
    formatted.sourceFile = rec.sourceFile;
    return formatted;
  });

  const blob = new Blob([JSON.stringify(rows, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `CargoDoc_${moduleType}_${todayStamp()}.json`;
  a.click();
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
