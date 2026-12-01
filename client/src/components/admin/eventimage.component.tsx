import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { ImagePlus } from "lucide-react";
import { adminField, adminHint } from "../../lib/admin-styles";

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function EventImage({ currentImage, required, onChange, onError }: {
  currentImage?: string;
  required: boolean;
  onChange: (image: File | null) => void;
  onError: (message: string) => void;
}) {
  const id = useId();
  const previewRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  const selectImage = (event: ChangeEvent<HTMLInputElement>) => {
    const image = event.currentTarget.files?.[0] || null;
    if (image && (!imageTypes.has(image.type) || image.size > 5 * 1024 * 1024)) {
      event.currentTarget.value = "";
      onError("Choose a JPG, PNG, or WebP image no larger than 5 MB.");
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
      setPreview(null);
      onChange(null);
      return;
    }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const imageUrl = image ? URL.createObjectURL(image) : null;
    previewRef.current = imageUrl;
    setPreview(imageUrl);
    onChange(image);
    onError("");
  };

  const source = preview || currentImage;
  return (
    <div className="min-[480px]:col-span-2">
      <label className={adminField} htmlFor={id}>
        Cover image
        <span className="flex min-w-0 items-center gap-3 rounded-lg border border-line bg-surface-muted p-3">
          {source ? (
            <img src={source} alt="Event cover preview" className="h-20 w-28 shrink-0 rounded-md object-cover" />
          ) : (
            <span className="flex h-20 w-24 shrink-0 items-center justify-center rounded-md border border-dashed border-line text-subtle">
              <ImagePlus size={24} aria-hidden="true" />
            </span>
          )}
          <span className="min-w-0 flex-1 text-xs leading-relaxed text-subtle">
            {currentImage ? "Choose a new photo to replace this cover." : "Choose a cover for your event."}
          </span>
        </span>
        <input id={id} type="file" accept="image/jpeg,image/png,image/webp" required={required} onChange={selectImage} aria-describedby={`${id}-help`} className="file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1.5 file:text-xs file:text-foreground" />
      </label>
      <p id={`${id}-help`} className={`${adminHint} mt-2`}>JPG, PNG, or WebP, up to 5 MB. Landscape images work best. Your image uploads when you save.</p>
    </div>
  );
}
