import type { AdminEvent, EventCategory } from "../../lib/admin-api";
import { adminField, adminHint } from "../../lib/admin-styles";
import EventImage from "./eventimage.component";

function localDateTime(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export default function EventDetails({ event, eventTypes, onImageChange, onError }: {
  event: AdminEvent | null;
  eventTypes: EventCategory[];
  onImageChange: (image: File | null) => void;
  onError: (message: string) => void;
}) {
  return (
    <>
      <div className="min-w-0 [&>h3]:mb-4 [&>h3]:text-base [&>h3]:font-medium [&>h3]:tracking-tight">
        <h3>The essentials</h3>
        <div className="grid min-w-0 gap-4 min-[480px]:grid-cols-2">
          <label className={`${adminField} min-[480px]:col-span-2`}>
            Event name
            <input
              name="title"
              defaultValue={event?.title}
              required
              maxLength={256}
              placeholder="Give the night a name"
            />
          </label>
          <label className={adminField}>
            Event category
            <select
              name="event_type"
              defaultValue={event?.event_type || eventTypes[0]?.name}
              required
            >
              {eventTypes.map((type) => (
                <option key={type.id} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </label>
          <label className={adminField}>
            Guest capacity
            <input
              name="ticket_count"
              type="number"
              min={1}
              max={1000000}
              step={1}
              defaultValue={event?.ticket_count}
              required
              placeholder="500"
            />
          </label>
          <label className={`${adminField} min-[480px]:col-span-2`}>
            What’s the vibe?
            <textarea
              name="description"
              rows={4}
              defaultValue={event?.description}
              maxLength={2000}
              required
              placeholder="Tell guests what they can look forward to."
            />
          </label>
          <EventImage currentImage={event?.image_path} required={!event?.image_path} onChange={onImageChange} onError={onError} />
        </div>
      </div>
      <div className="min-w-0 [&>h3]:mb-4 [&>h3]:text-base [&>h3]:font-medium [&>h3]:tracking-tight">
        <h3>When & where</h3>
        <div className="grid min-w-0 gap-4 min-[480px]:grid-cols-2">
          <label className={`${adminField} min-[480px]:col-span-2`}>
            Venue / location
            <input
              name="location"
              defaultValue={event?.location}
              maxLength={256}
              required
              placeholder="Venue name and address"
            />
          </label>
          <label className={adminField}>
            Starts
            <input
              name="start_date"
              type="datetime-local"
              defaultValue={
                event ? localDateTime(event.start_date) : undefined
              }
              required
            />
          </label>
          <label className={adminField}>
            Ends
            <input
              name="end_date"
              type="datetime-local"
              defaultValue={
                event ? localDateTime(event.end_date) : undefined
              }
              required
            />
          </label>
        </div>
        <p className={`${adminHint} mt-3`}>
          Dates use your device’s time zone (
          {Intl.DateTimeFormat().resolvedOptions().timeZone}).
        </p>
      </div>
    </>
  );
}
