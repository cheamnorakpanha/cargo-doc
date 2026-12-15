import type { Worker } from "tesseract.js";
import { BaseOCRProvider } from "./BaseOCRProvider";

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
        return createWorker("eng", OEM.LSTM_ONLY);
      })().catch((err) => {
        this.workerPromise = null;
        throw err;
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
