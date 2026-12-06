import { useId, useState } from "react";
import { Expand } from "lucide-react";
import PhotoViewer from "./photoviewer.component";
import type { GalleryPhoto } from "./photoviewer.component";
import Reveal from "./reveal.component";

export default function EventGallery({ photos, title = "Inside the event", description = "Previous editions, familiar faces, and the atmosphere to expect." }: {
  photos: GalleryPhoto[];
  title?: string;
  description?: string;
}) {
  const id = useId();
  const [selected, setSelected] = useState<number | null>(null);
  if (!photos.length) return null;
  return (
    <section className="pt-10 sm:pt-14" aria-labelledby={id}>
      <Reveal className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 id={id} className="section-heading">{title}</h2>
          <p className="mt-3 max-w-xl text-xs leading-6 text-subtle sm:text-sm">{description}</p>
        </div>
        <span className="shrink-0 font-display text-xs text-subtle">{photos.length} {photos.length === 1 ? "photo" : "photos"}</span>
      </Reveal>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4" aria-label="Event photo gallery">
        {photos.map((photo, index) => (
          <Reveal as="li" key={photo.src} delay={(index % 3) * 0.05} className="min-w-0">
            <button type="button" onClick={() => setSelected(index)} aria-label={`View photo ${index + 1}: ${photo.alt}`} className="group relative block aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-muted sm:rounded-2xl">
              <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]" />
              <span className="absolute right-2.5 bottom-2.5 inline-flex size-8 items-center justify-center rounded-full bg-black/60 text-white"><Expand size={15} aria-hidden="true" /></span>
            </button>
          </Reveal>
        ))}
      </ul>
      {selected !== null && <PhotoViewer photos={photos} index={selected} onChange={setSelected} onClose={() => setSelected(null)} />}
    </section>
  );
}
