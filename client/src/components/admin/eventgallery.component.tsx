import { useEffect, useId, useRef } from "react";
import type { ChangeEvent } from "react";
import { Images, X } from "lucide-react";
import { adminField, adminHint, adminIconButton } from "../../lib/admin-styles";
import type { EventGalleryImage } from "../../lib/event-gallery";
export type { EventGalleryImage } from "../../lib/event-gallery";

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxPhotos = 12;

export default function EventGallery({ images, onChange, onError }: {
  images: EventGalleryImage[];
  onChange: (images: EventGalleryImage[]) => void;
  onError: (message: string) => void;
}) {
  const id = useId();
  const previews = useRef(new Set<string>());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const selectImages = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (images.length + files.length > maxPhotos) {
      onError(`Choose up to ${maxPhotos} gallery photos per event. Remove a photo to make room.`);
      return;
    }
    if (files.some((file) => !imageTypes.has(file.type) || file.size > 5 * 1024 * 1024)) {
      onError("Each gallery photo must be a JPG, PNG, or WebP image no larger than 5 MB.");
      return;
    }
    onChange([...images, ...files.map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { id: crypto.randomUUID(), imagePath: "", file, preview };
    })]);
    onError("");
  };

  const removeImage = (image: EventGalleryImage) => {
    if (image.preview) {
      URL.revokeObjectURL(image.preview);
      previews.current.delete(image.preview);
    }
    onChange(images.filter((entry) => entry.id !== image.id));
    onError("");
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-medium tracking-tight">Event gallery</h3>
          <p className={`${adminHint} mt-2 max-w-lg`}>Add photos from previous editions or images that capture the atmosphere. These appear below the tickets on the event page.</p>
        </div>
        <span className="shrink-0 rounded-md bg-surface-muted px-2 py-1 text-xs text-subtle" aria-label={`${images.length} of ${maxPhotos} photos selected`}>{images.length}/{maxPhotos}</span>
      </div>
      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Gallery photos">
          {images.map((image, index) => (
            <li key={image.id} className="relative min-w-0 overflow-hidden rounded-lg border border-line bg-surface-muted">
              <img src={image.preview || image.imagePath} alt={`Gallery preview ${index + 1}`} className="aspect-[4/3] w-full object-cover" />
              <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                <span className="truncate text-[11px] text-subtle">{image.file?.name || `Photo ${index + 1}`}</span>
                <button type="button" onClick={() => removeImage(image)} className={`${adminIconButton} size-9`} aria-label={`Remove gallery photo ${index + 1}`}><X size={15} aria-hidden="true" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label htmlFor={id} className={adminField}>
        <span className="flex items-center gap-2"><Images size={16} aria-hidden="true" /> Add gallery photos <span className="text-subtle">(optional)</span></span>
        <input id={id} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={images.length >= maxPhotos} onChange={selectImages} aria-describedby={`${id}-help`} className="file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1.5 file:text-xs file:text-foreground" />
      </label>
      <p id={`${id}-help`} className={adminHint}>Up to {maxPhotos} photos. JPG, PNG, or WebP, up to 5 MB each. Photos upload when you save. The first photo appears first in the gallery.</p>
    </div>
  );
}
