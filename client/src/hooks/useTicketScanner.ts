import { useCallback, useEffect, useRef, useState } from "react";
import { createQRReader, QRReaderUnavailableError } from "../lib/qr-reader";
import type { QRScannerControls } from "../lib/qr-reader";

function cameraError(error: unknown): string {
  if (error instanceof QRReaderUnavailableError) return error.message;
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError") return "Camera access was denied. Allow camera access in your browser, or scan an image below.";
    if (error.name === "NotFoundError") return "No camera was found. Upload a ticket QR image or enter its ID instead.";
    if (error.name === "NotReadableError") return "Your camera is being used elsewhere. Close other camera apps and try again.";
  }
  return "The camera could not start. Try again, upload a QR image, or enter the ticket ID.";
}

export function useTicketScanner(onRead: (value: string) => void) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const controls = useRef<QRScannerControls | null>(null);
  const generation = useRef(0);
  const [status, setStatus] = useState<"idle" | "starting" | "scanning">("idle");
  const [error, setError] = useState("");
  const stop = useCallback((update = true) => {
    generation.current += 1;
    controls.current?.stop();
    controls.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    if (update) setStatus("idle");
  }, []);
  const start = async () => {
    stop();
    setError("");
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError("Camera scanning requires HTTPS or localhost. You can still upload a QR image or enter a ticket ID.");
      return;
    }
    if (document.hidden) return;
    const attempt = generation.current;
    setStatus("starting");
    try {
      const reader = await createQRReader();
      if (attempt !== generation.current) return;
      const media = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (attempt !== generation.current || !video.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      const scanner = await reader.decodeFromStream(media, video.current, (result, _error, session) => {
        if (!result || attempt !== generation.current) return;
        session.stop();
        stop();
        onRead(result.getText());
      });
      if (attempt !== generation.current) scanner.stop();
      else {
        controls.current = scanner;
        setStatus("scanning");
      }
    } catch (error) {
      if (attempt !== generation.current) return;
      stop();
      setError(cameraError(error));
    }
  };
  useEffect(() => {
    const pause = () => { if (document.hidden) stop(); };
    const leave = () => stop();
    document.addEventListener("visibilitychange", pause);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      window.removeEventListener("pagehide", leave);
      stop(false);
    };
  }, [stop]);
  return { video, status, error, start, stop };
}
