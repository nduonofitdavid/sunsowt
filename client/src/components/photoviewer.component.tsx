import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface GalleryPhoto { src: string; alt: string }

export default function PhotoViewer({ photos, index, onChange, onClose }: {
  photos: GalleryPhoto[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);
  const close = () => dialog.current?.close();
  const move = (direction: number) => onChange((index + direction + photos.length) % photos.length);
  const controlClass = "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/70 text-white hover:bg-white/15";

  return (
    <dialog ref={dialog} aria-label="Event photos" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) close(); }} onKeyDown={(event) => {
      if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
    }} className="fixed m-auto h-[min(90dvh,900px)] max-h-none w-[min(1100px,calc(100vw-24px))] max-w-none overflow-hidden rounded-2xl border border-white/20 bg-black p-0 text-white [--focus-color:var(--color-primary)] backdrop:bg-black/85">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <p aria-live="polite" className="font-display text-xs text-white/75">Photo {index + 1} of {photos.length}</p>
          <button type="button" autoFocus onClick={close} className={controlClass} aria-label="Close photo viewer"><X size={20} aria-hidden="true" /></button>
        </div>
        <img src={photos[index].src} alt={photos[index].alt} className="h-0 min-h-0 w-full flex-1 object-contain" />
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <button type="button" onClick={() => move(-1)} className={controlClass} disabled={photos.length < 2} aria-label="Previous photo"><ChevronLeft size={20} aria-hidden="true" /></button>
          <p className="text-center text-xs leading-5 text-white/70">{photos[index].alt}</p>
          <button type="button" onClick={() => move(1)} className={controlClass} disabled={photos.length < 2} aria-label="Next photo"><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      </div>
    </dialog>
  );
}
