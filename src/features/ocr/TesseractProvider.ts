import type { Worker } from "tesseract.js";
import { BaseOCRProvider } from "./BaseOCRProvider";

/**
 * All Tesseract.js runtime assets are served from our own origin (copied into
 * public/tesseract by scripts/copy-ocr-assets.mjs), so OCR works fully offline
 * and never contacts a CDN. Paths are resolved against window.location by tesseract.js.
 */
const TESSERACT_PATHS = {
  workerPath: "/tesseract/worker.min.js",
  // Directory: tesseract.js picks the best tesseract-core-*.wasm.js build for the device.
  corePath: "/tesseract",
  // Loads `${langPath}/eng.traineddata.gz` (LSTM "best_int" model).
  langPath: "/tesseract/lang",
};

/**
 * Client-side OCR provider powered by Tesseract.js WebAssembly.
 * Lazily initializes a single worker and reuses it across pages until terminated.
 */
export class TesseractProvider implements BaseOCRProvider {
  name = "Tesseract.js";
  private workerPromise: Promise<Worker> | null = null;

  private async getWorker(): Promise<Worker> {
    if (typeof window === "undefined") {
      throw new Error("Tesseract.js OCR must run in a browser environment.");
    }

    if (!this.workerPromise) {
      this.workerPromise = (async () => {
        const { createWorker, OEM } = await import("tesseract.js");
        return createWorker("eng", OEM.LSTM_ONLY, TESSERACT_PATHS);
      })().catch((err) => {
        this.workerPromise = null;
        throw new Error(
          `Could not start the local OCR engine (${err instanceof Error ? err.message : String(err)}).`
        );
      });
    }

    return this.workerPromise;
  }

  async parseImage(imageBlob: Blob): Promise<string> {
    const worker = await this.getWorker();
    const {
      data: { text },
    } = await worker.recognize(imageBlob);
    return text;
  }

  async terminate(): Promise<void> {
    if (!this.workerPromise) return;
    const pendingWorker = this.workerPromise;
    this.workerPromise = null;
    try {
      const worker = await pendingWorker;
      await worker.terminate();
    } catch {
      // Ignore cleanup errors if worker initialization failed
    }
  }
}
