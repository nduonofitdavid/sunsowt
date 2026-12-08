import { useState } from "react";
import type { FormEvent } from "react";
import { api, errorMessage } from "../../lib/api";
import { adminMutation } from "../../lib/admin-api";
import type { AdminEvent, EventCategory, TicketCategory } from "../../lib/admin-api";
import { Feedback, Modal } from "./index";
import { adminButton, adminModalBody, adminModalFooter, adminSecondaryButton } from "../../lib/admin-styles";
import EventDetails from "./eventdetails.component";
import EventPrices from "./eventprices.component";
import type { EventPriceDraft } from "./eventprices.component";
import EventGallery from "./eventgallery.component";
import type { EventGalleryImage } from "./eventgallery.component";
import { uploadEventGallery } from "../../lib/event-gallery";

export default function EventForm({
  event,
  eventTypes,
  ticketTypes,
  onClose,
  onSaved,
}: {
  event: AdminEvent | null;
  eventTypes: EventCategory[];
  ticketTypes: TicketCategory[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [prices, setPrices] = useState<EventPriceDraft[]>(
    () =>
      event?.prices.map((price) => ({
        ...price,
        key: crypto.randomUUID(),
      })) || [
        {
          key: crypto.randomUUID(),
          ticket_type_id: ticketTypes[0]?.id || "",
          price: 0,
        },
      ],
  );
  const [image, setImage] = useState<File | null>(null);
  const [uploadedImagePath, setUploadedImagePath] = useState("");
  const [gallery, setGallery] = useState<EventGalleryImage[]>(() => (event?.gallery_images || []).map((imagePath) => ({ id: crypto.randomUUID(), imagePath })));
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const submit = async (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    if (busy) return;
    setError("");
    const form = new FormData(submitEvent.currentTarget);
    const start = new Date(String(form.get("start_date")));
    const end = new Date(String(form.get("end_date")));
    if (!(start < end)) {
      setError("The end date must be after the start date.");
      return;
    }
    if (
      new Set(prices.map((price) => price.ticket_type_id)).size !==
      prices.length
    ) {
      setError("Choose each ticket type only once.");
      return;
    }
    if (!image && !event?.image_path) {
      setError("Choose a cover image for this event.");
      return;
    }
    setBusy(true);
    try {
      let imagePath = uploadedImagePath || event?.image_path || "";
      if (image && !uploadedImagePath) {
        setProgress("Uploading the cover image…");
        const upload = new FormData();
        upload.set("image", image);
        const result = await api<{ image_path: string }>("/admin/events/upload-image", { method: "POST", body: upload });
        imagePath = result.image_path;
        setUploadedImagePath(imagePath);
      }
      const galleryImages = await uploadEventGallery(gallery, (id, imagePath) => {
        setGallery((current) => current.map((entry) => entry.id === id ? { ...entry, imagePath } : entry));
      }, setProgress);
      setProgress("Saving event details…");
      await adminMutation(
        event ? `events/edit/${event.id}` : "events/create",
        {
          title: String(form.get("title")).trim(),
          event_type: form.get("event_type"),
          image_path: imagePath,
          gallery_images: galleryImages,
          description: String(form.get("description")).trim(),
          location: String(form.get("location")).trim(),
          start_date: start.toISOString(),
          end_date: end.toISOString(),
          ticket_count: Number(form.get("ticket_count")),
          is_active: form.get("is_active") === "on",
          is_featured_event: form.get("is_featured_event") === "on",
          prices: prices.map(({ ticket_type_id, price }) => ({
            ticket_type_id,
            price,
          })),
        },
        event ? "PUT" : "POST",
      );
      onSaved();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
      setProgress("");
    }
  };
  return (
    <Modal
      wide
      title={event ? "Edit event" : "Plan the next great night"}
      description={
        event
          ? "Updates are saved with an activity record. Prices with booked or reserved tickets are protected."
          : "Start with the details. Keep it as a draft until you’re ready to go live."
      }
      busy={busy}
      onClose={onClose}
    >
      <form onSubmit={(submitEvent) => void submit(submitEvent)}>
        <fieldset
          disabled={busy}
          className={`${adminModalBody} space-y-9 disabled:opacity-70`}
        >
          <EventDetails event={event} eventTypes={eventTypes} onImageChange={(selected) => {
            setImage(selected);
            setUploadedImagePath("");
          }} onError={setError} />
          <EventGallery images={gallery} onChange={setGallery} onError={setError} />
          <EventPrices prices={prices} ticketTypes={ticketTypes} onChange={setPrices} />
          {!ticketTypes.length && <Feedback error="Create a ticket type in Categories before adding ticket prices. Close this form to set one up." />}
          <div className="flex flex-col gap-5 [&>label]:flex [&>label]:items-start [&>label]:gap-3 [&_input]:mt-1 [&_input]:size-4 [&_input]:shrink-0 [&_input]:accent-deep-primary [&_strong]:block [&_strong]:font-display [&_strong]:text-sm [&_strong]:font-medium [&_small]:mt-1 [&_small]:block [&_small]:text-xs [&_small]:leading-relaxed [&_small]:text-subtle">
            <label>
              <input
                type="checkbox"
                name="is_active"
                defaultChecked={event?.is_active || false}
              />
              <span>
                <strong>Publish this event</strong>
                <small>
                  Make it visible on the website and available for ticket sales.
                </small>
              </span>
            </label>
            <label>
              <input
                type="checkbox"
                name="is_featured_event"
                defaultChecked={event?.is_featured_event || false}
              />
              <span>
                <strong>Feature on the homepage</strong>
                <small>Give the event a little extra attention.</small>
              </span>
            </label>
          </div>
          <Feedback error={error} />
        </fieldset>
        {progress && <p className="px-5 pb-4 text-xs text-subtle sm:px-7" role="status" aria-live="polite">{progress}</p>}
        <div className={adminModalFooter}>
          <button
            className={adminSecondaryButton}
            type="button"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className={adminButton}
            disabled={busy || !eventTypes.length || !ticketTypes.length}
          >
            {busy ? "Saving event…" : event ? "Save changes" : "Create event"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
