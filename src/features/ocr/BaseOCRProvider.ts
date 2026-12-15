export interface BaseOCRProvider {
  name: string;
  parseImage(imageBlob: Blob): Promise<string>;
  terminate?(): Promise<void>;
}
