import { BaseOCRProvider } from "./BaseOCRProvider";
import { TesseractProvider } from "./TesseractProvider";

export class OCRProviderFactory {
  static getProvider(name = "tesseract"): BaseOCRProvider {
    switch (name.toLowerCase()) {
      case "tesseract":
      case "tesseract.js":
        return new TesseractProvider();
      default:
        throw new Error(`Unsupported OCR provider: ${name}`);
    }
  }
}
