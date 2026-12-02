import { useState } from "react";
import type { FormEvent } from "react";
import { useApiResource } from "../../hooks/useApiResource";
import { errorMessage } from "../../lib/api";
import { adminMutation } from "../../lib/admin-api";
import type { AdminEvent } from "../../lib/admin-api";
import { uploadEventGallery } from "../../lib/event-gallery";
import type { EventGalleryImage } from "../../lib/event-gallery";
import { adminButton, adminHint, adminModalBody, adminModalFooter, adminSecondaryButton } from "../../lib/admin-styles";
import { Feedback, Modal } from "./index";
import EventGallery from "./eventgallery.component";

export default function EventPhotoLibrary({ event, onClose, onSaved }: { event: AdminEvent; onClose: () => void; onSaved: () => void }) {
  const resource = useApiResource<AdminEvent>(`/admin/events/${encodeURIComponent(event.id)}`);
  const [busy, setBusy] = useState(false);

  return (
    <Modal wide title="Event photo library" description={`Manage photos for “${event.title}”. Published events appear in the website’s photo library.`} busy={busy} onClose={onClose}>
      {resource.loading && <p className={`${adminModalBody} ${adminHint}`} role="status">Loading event photos…</p>}
      {resource.error && (
        <div className={`${adminModalBody} space-y-4`}>
          <Feedback error={resource.error} />
          <button type="button" className={adminSecondaryButton} onClick={resource.reload}>Try again</button>
        </div>
      )}
      {resource.data && <PhotoLibraryForm event={resource.data} busy={busy} setBusy={setBusy} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function PhotoLibraryForm({ event, busy, setBusy, onClose, onSaved }: { event: AdminEvent; busy: boolean; setBusy: (value: boolean) => void; onClose: () => void; onSaved: () => void }) {
  const [gallery, setGallery] = useState<EventGalleryImage[]>(() => (event.gallery_images || []).map((imagePath) => ({ id: crypto.randomUUID(), imagePath })));
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");

  const submit = async (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const galleryImages = await uploadEventGallery(gallery, (id, imagePath) => {
        setGallery((current) => current.map((image) => image.id === id ? { ...image, imagePath } : image));
      }, setProgress);
      setProgress("Saving photo library…");
      await adminMutation(`events/${encodeURIComponent(event.id)}/gallery`, { gallery_images: galleryImages }, "PATCH");
      onSaved();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
      setProgress("");
    }
  };

  return (
    <form onSubmit={(submitEvent) => void submit(submitEvent)}>
      <fieldset disabled={busy} className={`${adminModalBody} space-y-5 disabled:opacity-70`}>
        <EventGallery images={gallery} onChange={setGallery} onError={setError} />
        <p className={adminHint}>Photos are public while the event is published. Disabled events keep their photos private. Remove every photo to hide this event’s album from the public library.</p>
        <Feedback error={error} />
        {progress && <p className={adminHint} role="status" aria-live="polite">{progress}</p>}
      </fieldset>
      <div className={adminModalFooter}>
        <button type="button" className={adminSecondaryButton} disabled={busy} onClick={onClose}>Cancel</button>
        <button type="submit" className={adminButton} disabled={busy}>{busy ? "Saving photos…" : "Save photos"}</button>
      </div>
    </form>
  );
}
