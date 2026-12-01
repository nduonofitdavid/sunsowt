export interface QRScannerControls { stop: () => void }
interface QRResult { getText: () => string }
interface QRReader {
  decodeFromStream: (stream: MediaStream, video: HTMLVideoElement, callback: (result: QRResult | undefined, error: unknown, controls: QRScannerControls) => void) => Promise<QRScannerControls>;
  decodeFromImageUrl: (url: string) => Promise<QRResult>;
}
interface QRModule {
  BrowserQRCodeReader: new (hints: undefined, options: { delayBetweenScanAttempts: number; delayBetweenScanSuccess: number }) => QRReader;
}

// Load the pinned upstream browser distribution only when staff start a scan.
const readerUrl = "https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/+esm";
export class QRReaderUnavailableError extends Error {
  constructor() {
    super("The QR scanner could not load. Check your internet connection and try again, or enter the ticket ID instead.");
    this.name = "QRReaderUnavailableError";
  }
}

export async function createQRReader(): Promise<QRReader> {
  let module: QRModule;
  try {
    module = await import(/* @vite-ignore */ readerUrl) as QRModule;
    if (typeof module.BrowserQRCodeReader !== "function") throw new Error("Missing QR reader");
  } catch {
    throw new QRReaderUnavailableError();
  }
  return new module.BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 200, delayBetweenScanSuccess: 500 });
}
