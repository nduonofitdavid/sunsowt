import { useState } from "react";
import type { FormEvent } from "react";
import { Plus } from "lucide-react";
import { adminMutation } from "../../lib/admin-api";
import type { EventCategory, TicketCategory } from "../../lib/admin-api";
import { errorMessage } from "../../lib/api";
import { Feedback, Modal, ResourceState } from "./index";
import { adminButton, adminField, adminModalBody, adminModalFooter, adminSecondaryButton } from "../../lib/admin-styles";

export default function EventCategories({
  eventTypes,
  ticketTypes,
  loading,
  loadError,
  onRetry,
  onClose,
  onSaved,
}: {
  eventTypes: EventCategory[];
  ticketTypes: TicketCategory[];
  loading: boolean;
  loadError: string;
  onRetry: () => void;
  onClose: () => void;
  onSaved: (kind: "event" | "ticket") => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [feedbackKind, setFeedbackKind] = useState<"event" | "ticket" | null>(null);
  const create = async (
    event: FormEvent<HTMLFormElement>,
    kind: "event" | "ticket",
  ) => {
    event.preventDefault();
    if (busy) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    setBusy(true);
    setFeedbackKind(kind);
    setError("");
    setSuccess("");
    try {
      await adminMutation(`events/create/${kind}-type`, {
        name: String(form.get("name")).trim(),
        ...(kind === "ticket"
          ? { title: String(form.get("title")).trim() }
          : {}),
      });
      setSuccess(
        `${kind === "event" ? "Event category" : "Ticket type"} created.`,
      );
      element.reset();
      onSaved(kind);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title="Categories & ticket types"
      description="Create reusable categories before adding your events and prices."
      busy={busy}
      onClose={onClose}
    >
      <div className={adminModalBody}>
        <ResourceState loading={loading} error={loadError} onRetry={onRetry}>
          <form
            className="flex min-w-0 flex-col gap-4 [&+form]:mt-9 [&>h3]:text-base [&>h3]:font-medium [&>h3]:tracking-tight [&>button]:self-start"
            onSubmit={(event) => void create(event, "event")}
          >
            <h3>Event categories</h3>
            <div className="flex flex-wrap gap-2 [&>span]:rounded-md [&>span]:bg-surface-muted [&>span]:px-2.5 [&>span]:py-1.5 [&>span]:font-display [&>span]:text-xs [&>span]:text-foreground [&>p]:text-xs [&>p]:text-subtle">
              {eventTypes.length ? (
                eventTypes.map((type) => <span key={type.id}>{type.name}</span>)
              ) : (
                <p>No categories yet.</p>
              )}
            </div>
            <label className={adminField}>
              Category name
              <input
                name="name"
                required
                maxLength={20}
                placeholder="Club night"
                disabled={busy}
              />
            </label>
            <button className={adminSecondaryButton} disabled={busy}>
              <Plus size={15} aria-hidden="true" />
              Add category
            </button>
            {feedbackKind === "event" && <Feedback error={error} success={success} />}
          </form>
          <form
            className="flex min-w-0 flex-col gap-4 [&+form]:mt-9 [&>h3]:text-base [&>h3]:font-medium [&>h3]:tracking-tight [&>button]:self-start"
            onSubmit={(event) => void create(event, "ticket")}
          >
            <h3>Ticket types</h3>
            <div className="flex flex-wrap gap-2 [&>span]:rounded-md [&>span]:bg-surface-muted [&>span]:px-2.5 [&>span]:py-1.5 [&>span]:font-display [&>span]:text-xs [&>span]:text-foreground [&>p]:text-xs [&>p]:text-subtle">
              {ticketTypes.length ? (
                ticketTypes.map((type) => (
                  <span key={type.id}>{type.name}</span>
                ))
              ) : (
                <p>No ticket types yet.</p>
              )}
            </div>
            <div className="grid min-w-0 gap-4 min-[480px]:grid-cols-2">
              <label className={adminField}>
                Name
                <input
                  name="name"
                  required
                  maxLength={256}
                  placeholder="General admission"
                  disabled={busy}
                />
              </label>
              <label className={adminField}>
                Description
                <input
                  name="title"
                  required
                  maxLength={256}
                  placeholder="Access to the main floor"
                  disabled={busy}
                />
              </label>
            </div>
            <button className={adminSecondaryButton} disabled={busy}>
              <Plus size={15} aria-hidden="true" />
              Add ticket type
            </button>
            {feedbackKind === "ticket" && <Feedback error={error} success={success} />}
          </form>
        </ResourceState>
      </div>
      <div className={adminModalFooter}>
        <button
          type="button"
          className={adminButton}
          disabled={busy}
          onClick={onClose}
        >
          Done
        </button>
      </div>
    </Modal>
  );
}
