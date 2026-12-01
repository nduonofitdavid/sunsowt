import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, ScanLine, Square } from "lucide-react";
import { useTicketScanner } from "../../hooks/useTicketScanner";
import { adminButton, adminSecondaryButton } from "../../lib/admin-styles";
import { createQRReader, QRReaderUnavailableError } from "../../lib/qr-reader";

export default function TicketScanner({ onRead }: { onRead: (value: string) => void }) {
  const { video, status, error, start, stop } = useTicketScanner(onRead);
  const operation = useRef(0);
  const [reading, setReading] = useState(false);
  const [imageError, setImageError] = useState("");
  const readImage = useCallback(async (file: File) => {
    stop();
    setImageError("");
    if (!/^image\/(png|jpeg|webp|gif|bmp|avif)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
      setImageError("Choose a PNG, JPG, WebP, GIF, BMP, or AVIF image smaller than 10 MB.");
      return;
    }
    const attempt = ++operation.current;
    setReading(true);
    const url = URL.createObjectURL(file);
    try {
      const reader = await createQRReader();
      const result = await reader.decodeFromImageUrl(url);
      if (attempt === operation.current) onRead(result.getText());
    } catch (error) {
      if (attempt === operation.current) setImageError(error instanceof QRReaderUnavailableError ? error.message : "No readable QR code was found. Use a clear, uncropped image, or enter the ticket ID below.");
    } finally {
      URL.revokeObjectURL(url);
      if (attempt === operation.current) setReading(false);
    }
  }, [stop, onRead]);
  useEffect(() => () => { operation.current += 1; }, []);
  return (
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6" aria-labelledby="ticket-camera-heading">
      <h2 id="ticket-camera-heading" className="font-display text-lg text-foreground">Scan a guest’s ticket</h2>
      <p className="mt-2 max-w-lg text-xs leading-relaxed text-subtle">Point the rear camera at the QR code. Review the ticket before confirming admission.</p>
      <div className="relative mt-5 aspect-[4/3] max-h-96 overflow-hidden rounded-xl bg-[#171713]">
        <video ref={video} muted autoPlay playsInline aria-label="Ticket QR camera preview" className={`size-full object-cover ${status === "idle" ? "opacity-0" : ""}`} />
        {status === "idle" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-white/70">
            <ScanLine size={46} strokeWidth={1.25} aria-hidden="true" />
            <span className="text-xs">Your camera stays off until you start scanning.</span>
          </div>
        ) : (
          <div className="pointer-events-none absolute inset-8 rounded-2xl border border-white/70" aria-hidden="true" />
        )}
      </div>
      <p role="status" className="mt-3 text-[11px] text-subtle">{reading ? "Reading QR image…" : status === "starting" ? "Starting camera…" : status === "scanning" ? "Camera active. Hold the QR code inside the frame." : "Camera off"}</p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {status === "idle" ? (
          <button type="button" className={adminButton} disabled={reading} onClick={() => { setImageError(""); void start(); }}><Camera size={16} aria-hidden="true" />Start camera</button>
        ) : (
          <button type="button" className={adminSecondaryButton} onClick={() => stop()}><Square size={14} aria-hidden="true" />Stop camera</button>
        )}
        <label className={`${adminSecondaryButton} relative cursor-pointer focus-within:border-primary ${reading ? "pointer-events-none opacity-45" : ""}`}>
          <ImagePlus size={16} aria-hidden="true" />{reading ? "Reading image…" : "Scan an image"}
          <input aria-label="Scan a QR code from an image" className="absolute inset-0 size-full cursor-pointer opacity-0" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" disabled={reading} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void readImage(file); }} />
        </label>
      </div>
      {(error || imageError) && <p role="alert" className="mt-4 text-xs leading-relaxed text-red-700 dark:text-red-300">{imageError || error}</p>}
    </section>
  );
}
