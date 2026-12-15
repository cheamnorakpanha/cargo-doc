/**
 * PDF Processing utilities using pdfjs-dist.
 * Runs entirely on the client-side.
 */
import type { PDFDocumentProxy } from "pdfjs-dist";

type PdfJs = typeof import("pdfjs-dist");

let pdfjsPromise: Promise<PdfJs> | null = null;

// Dynamically load pdfjs to keep initial bundle size small
const loadPdfJS = (): Promise<PdfJs> => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("PDF.js must be executed in a browser environment"));
  }

  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist")
      .then((pdfjs) => {
        // Serve the worker from our own bundle (not a CDN) so PDF parsing keeps
        // working offline / as an installed PWA and always matches the library version.
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();
        return pdfjs;
      })
      .catch((err) => {
        pdfjsPromise = null;
        throw err;
      });
  }

  return pdfjsPromise;
};

/**
 * Opens a PDF file. The caller must call `close()` when finished to release
 * the document's worker-side memory.
 */
export async function openPdf(
  file: File
): Promise<{ pdf: PDFDocumentProxy; close: () => Promise<void> }> {
  const pdfjs = await loadPdfJS();
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  try {
    const pdf = await task.promise;
    return { pdf, close: () => task.destroy() };
  } catch (err) {
    await task.destroy().catch(() => {});
    throw err;
  }
}

/**
 * Extracts text content directly from the PDF's text layer if it exists.
 */
export async function extractTextFromPdf(
  pdf: PDFDocumentProxy
): Promise<{ text: string; pageCount: number; isOcrRequired: boolean }> {
  const pageCount = pdf.numPages;

  let fullText = "";
  let textLayerHasContent = false;

  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    try {
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => {
          if ("str" in item) {
            return item.str + (item.hasEOL ? "\n" : "");
          }
          return "";
        })
        .join("");

      fullText += `--- Page ${i} ---\n${pageText}\n\n`;

      // Check if we actually extracted characters or if it's just whitespace/empty
      if (pageText.trim().length > 10) {
        textLayerHasContent = true;
      }
    } finally {
      page.cleanup();
    }
  }

  // If the extracted text layer has almost no content, OCR is required (e.g. scanned image PDF)
  return {
    text: fullText,
    pageCount,
    isOcrRequired: !textLayerHasContent,
  };
}

/**
 * Renders a specific PDF page to an image Blob for OCR processing.
 */
export async function renderPageToImage(
  pdf: PDFDocumentProxy,
  pageNumber: number
): Promise<Blob> {
  const page = await pdf.getPage(pageNumber);

  // Render at 2x for crisp OCR, but cap the canvas size: oversized pages
  // (e.g. A0 drawings) otherwise exceed browser canvas limits and render blank.
  const MAX_DIMENSION = 4096;
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(2, MAX_DIMENSION / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not get 2d context for rendering PDF page to canvas");
  }

  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  try {
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Failed to convert canvas to blob for page ${pageNumber}`));
        }
      }, "image/png");
    });
  } finally {
    page.cleanup();
    // Release the canvas backing store immediately (large pages are tens of MB).
    canvas.width = 0;
    canvas.height = 0;
  }
}
