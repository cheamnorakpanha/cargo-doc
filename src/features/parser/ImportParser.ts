import { BaseParser } from "./BaseParser";
import { ExtractedRecord } from "./types";

export class ImportParser extends BaseParser {
  parse(text: string, fileName: string): ExtractedRecord[] {
    console.log("==== EXTRACTED TEXT FROM PDF ====");
    console.log(text);
    console.log("=================================");

    // Split text by page delimiters added in pdf.ts and useFilePipeline.ts
    const pages = text.split(/--- Page \d+(?: \(OCR\))? ---/i).filter(page => page.trim().length > 0);

    // Fallback if no delimiters are found (e.g., single page without delimiter)
    if (pages.length === 0) {
      pages.push(text);
    }

    const allRecords: ExtractedRecord[] = [];

    for (let i = 0; i < pages.length; i++) {
      const pageText = pages[i];
      const date = this.extractDate(pageText);
      const exportNumber = this.extractExportNumber(pageText);
      const bargeNumber = this.extractBargeNumber(pageText);
      const vins = this.extractVINs(pageText);

      const yearMatch = pageText.match(/YEAR[:\s]+(\d{4})/i);

      const baseRecord = {
        sourceFile: fileName,
        date,
        exportNumber,
        bargeNumber,
        power: this.extractPower(pageText),
        year: yearMatch ? yearMatch[1].trim() : "",
        amount: this.extractAmount(pageText),
        firstCheck: "",
        secondCheck: "",
        thirdCheck: "",
        flaggedNote: "",
      };

      // If no VINs found on this page, generate a single row with empty VIN to flag it
      if (vins.length === 0) {
        const recordWithoutVin = {
          ...baseRecord,
          id: `${fileName}-page-${i}-no-vin-${Date.now()}`,
          vin: "",
        };
        const validation = this.validateRecord(recordWithoutVin);
        allRecords.push({ ...recordWithoutVin, ...validation } as ExtractedRecord);
      } else {
        const pageRecords = vins.map((vin, index) => {
          const record = {
            ...baseRecord,
            id: `${fileName}-${vin}-${index}-${i}`,
            vin,
          };
          const validation = this.validateRecord(record);
          return { ...record, ...validation } as ExtractedRecord;
        });
        allRecords.push(...pageRecords);
      }
    }

    return allRecords;
  }

  /**
   * Extract engine power (e.g. "350CV") without pulling adjacent table columns.
   */
  private extractPower(pageText: string): string {
    const unitMatch = pageText.match(
      /POWER[:\s]+(\d+(?:[.,]\d+)?\s*(?:CV|HP|KW|PS|BHP))/i
    );
    if (unitMatch) {
      return unitMatch[1].replace(/\s+/g, "").toUpperCase();
    }

    const fallbackMatch = pageText.match(
      /POWER[:\s]+([A-Z0-9.,/-]+)(?=\s+\d+\.\d{2}|\s*[$|]|\s+S\d|[\r\n]|$)/i
    );
    return fallbackMatch ? fallbackMatch[1].replace(/\s+/g, "") : "";
  }

  /**
   * Extract the line-item/total amount, handling OCR quirks like "$" -> "S"
   * and "," -> "." in thousands separators (e.g. "S120.000.00" -> "120000").
   */
  private extractAmount(pageText: string): string {
    // 1. Table row containing quantity (e.g. "1.00") followed by price/amount columns
    const rowRegex = /(?:^|[^\d.])\d+[.,]00(?![\d.,])([^\r\n]*)/gm;
    let rowMatch: RegExpExecArray | null;
    while ((rowMatch = rowRegex.exec(pageText)) !== null) {
      const rowTail = rowMatch[1];
      const amounts = Array.from(
        rowTail.matchAll(
          /(?:[$S]|USD)?\s*(\d{1,3}(?:[.,]\d{3})+[.,]\d{2}|\d+[.,]\d{2})/gi
        ),
        (m) => m[1]
      );
      if (amounts.length > 0) {
        return this.normalizeAmount(amounts[amounts.length - 1]);
      }
    }

    // 2. Explicit "Amount" label nearby
    const labelMatch = pageText.match(
      /(?:Total\s+)?Amount[\s:$S|]{1,50}?(\d{1,3}(?:[.,]\d{3})+[.,]\d{2}|\d+[.,]\d{2})/i
    );
    if (labelMatch) {
      return this.normalizeAmount(labelMatch[1]);
    }

    // 3. Fallback: last currency-prefixed formatted amount on the page
    const currencyMatches = Array.from(
      pageText.matchAll(
        /(?:\$|USD\s*|S(?=\d{1,3}[.,]\d{3}))\s*(\d{1,3}(?:[.,]\d{3})+[.,]\d{2}|\d+[.,]\d{2})/gi
      ),
      (m) => m[1]
    );
    if (currencyMatches.length > 0) {
      return this.normalizeAmount(currencyMatches[currencyMatches.length - 1]);
    }

    return "";
  }

  /**
   * Normalize OCR/formatted currency strings (e.g. "120,000.00" or "120.000.00" -> "120000").
   */
  private normalizeAmount(raw: string): string {
    const decimalMatch = raw.match(/^(.*)[.,](\d{2})$/);
    if (decimalMatch) {
      const intPart = decimalMatch[1].replace(/[.,]/g, "");
      const decPart = decimalMatch[2];
      return decPart === "00" ? intPart : `${intPart}.${decPart}`;
    }
    return raw.replace(/[.,]/g, "");
  }
}
