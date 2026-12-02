import { useState } from "react";
import { CheckCircle2, ScanLine, ShieldCheck, Ticket } from "lucide-react";
import { useApiResource } from "../../hooks/useApiResource";
import { useNow } from "../../hooks/useNow";
import { errorMessage, formatDate } from "../../lib/api";
import { adminMutation } from "../../lib/admin-api";
import type { TicketPreview } from "../../lib/admin-api";
import { adminButton, adminDangerButton, adminDetailList, adminFeedbackNeutral, adminFeedbackSuccess, adminField, adminModalBody, adminSecondaryButton, } from "../../lib/admin-styles";
import { Feedback, Modal, ResourceState, StatusBadge } from ".";

export default function TicketDetails({
  id,
  version,
  signature,
  onClose,
  onUpdated,
}: {
  id: string;
  version?: number | null;
  signature?: string | null;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const now = useNow();
  const resource = useApiResource<TicketPreview>(
    `/admin/tickets/${encodeURIComponent(id)}${version == null ? "" : `?version=${version}${signature ? `&sig=${encodeURIComponent(signature)}` : ""}`}`,
  );
  const ticket = resource.data;
  const [action, setAction] = useState<"checkin" | "revoke" | "reissue" | null>(
    null,
  );
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const available =
    ticket &&
    ticket.is_event_active &&
    ticket.is_payment_successful &&
    new Date(ticket.event_end_date).getTime() > now &&
    !ticket.already_used;
  const confirm = async () => {
    if (!ticket || !action || busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (action === "checkin")
        await adminMutation(`verify-ticket/${ticket.id}?version=${ticket.delivery_version}${version == null ? "&manual=true" : signature ? `&sig=${encodeURIComponent(signature)}` : ""}`);
      else
        await adminMutation(
          action === "revoke" ? "revoke-ticket" : "tickets/reissue-ticket",
          { ticket_id: ticket.id, reason: reason.trim() || null },
        );
      setSuccess(
        action === "checkin"
          ? "Guest checked in successfully."
          : action === "revoke"
            ? `Ticket revoked.${ticket.attendee_email ? " The guest will be notified by email." : ""}`
            : `Ticket reissued.${ticket.attendee_email ? " An updated ticket email has been queued." : ""}`,
      );
      setAction(null);
      setReason("");
      resource.reload();
      onUpdated();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title="Ticket desk"
      description={version == null ? "Manual staff lookup. Verify the guest’s identity and event before admitting them." : "Confirm the guest and event before taking an action."}
      busy={busy}
      onClose={onClose}
    >
      <div className={adminModalBody}>
        {(success || error) && (
          <div className="mb-4">
            <Feedback success={success} error={error} />
          </div>
        )}
        <ResourceState {...resource} onRetry={resource.reload}>
          {ticket && (
            <>
              <div className="mb-5 flex items-center gap-4 rounded-xl border border-line bg-surface-muted p-4 sm:p-5">
                <Ticket
                  size={27}
                  className="shrink-0 text-[#a48750]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="mb-1 font-display text-[10px] uppercase tracking-[0.12em] text-subtle">
                    {ticket.ticket_type}
                  </p>
                  <h3 className="font-display text-lg font-medium [overflow-wrap:anywhere]">
                    {ticket.event_title}
                  </h3>
                  <span className="mt-1 block text-[11px] leading-relaxed text-subtle">
                    {formatDate(ticket.event_start_date)} · {ticket.location}
                  </span>
                </div>
              </div>
              <dl className={adminDetailList}>
                <div>
                  <dt>Guest</dt>
                  <dd>
                    {[ticket.attendee_firstname, ticket.attendee_lastname]
                      .filter(Boolean)
                      .join(" ") || "Guest"}
                    <small>
                      {ticket.attendee_email || "No attendee email"}
                    </small>
                  </dd>
                </div>
                <div>
                  <dt>Ticket ID</dt>
                  <dd className="font-mono text-[11px]">{ticket.id}</dd>
                </div>
                <div>
                  <dt>Payment</dt>
                  <dd>
                    <StatusBadge
                      tone={ticket.is_payment_successful ? "good" : "warning"}
                    >
                      {ticket.is_payment_successful
                        ? "Confirmed"
                        : "Unconfirmed"}
                    </StatusBadge>
                  </dd>
                </div>
                <div>
                  <dt>Admission</dt>
                  <dd>
                    <StatusBadge
                      tone={
                        ticket.already_used
                          ? "good"
                          : ticket.revoked
                            ? "danger"
                            : "neutral"
                      }
                    >
                      {ticket.already_used
                        ? "Checked in"
                        : ticket.revoked
                          ? "Revoked"
                          : "Not checked in"}
                    </StatusBadge>
                    {ticket.checked_in_at && (
                      <small>{formatDate(ticket.checked_in_at)}</small>
                    )}
                  </dd>
                </div>
              </dl>
              {!available && !ticket.already_used && (
                <div className={`${adminFeedbackNeutral} mt-4`}>
                  {!ticket.is_payment_successful
                    ? "Payment has not been confirmed."
                    : !ticket.is_event_active
                      ? "This event is currently disabled."
                      : "This event has ended."}{" "}
                  Check-in and reissue are unavailable.
                </div>
              )}
              {ticket.already_used ? (
                <div className={`${adminFeedbackSuccess} mt-4`}>
                  <CheckCircle2 size={18} aria-hidden="true" />
                  This ticket has already admitted one guest.
                </div>
              ) : !action ? (
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    className={adminButton}
                    disabled={!available || ticket.revoked}
                    onClick={() => {
                      setAction("checkin");
                      setError("");
                    }}
                  >
                    <ScanLine size={16} aria-hidden="true" />
                    {version == null ? "Check in from staff lookup" : "Check guest in"}
                  </button>
                  {ticket.revoked ? (
                    <button
                      type="button"
                      className={adminSecondaryButton}
                      disabled={!available}
                      onClick={() => {
                        setAction("reissue");
                        setError("");
                      }}
                    >
                      Reissue ticket
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`${adminSecondaryButton} text-[#a84132]! dark:text-red-300! dark:hover:text-red-200! hover:text-[#873328]!`}
                      onClick={() => {
                        setAction("revoke");
                        setError("");
                      }}
                    >
                      Revoke ticket
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-6 rounded-xl bg-surface-muted p-5">
                  <ShieldCheck
                    size={22}
                    className="mb-3 text-[#b78c52]"
                    aria-hidden="true"
                  />
                  <h3 className="mb-2 font-display text-lg font-medium">
                    {action === "checkin"
                      ? "Confirm guest admission"
                      : action === "revoke"
                        ? "Revoke this ticket?"
                        : "Restore this ticket?"}
                  </h3>
                  <p className="mb-4 text-[11px] leading-relaxed text-subtle">
                    {action === "checkin"
                      ? version == null ? "You are admitting this guest from a manual staff lookup. Verify their identity and event details before proceeding. This ticket admits one person once." : "This ticket will admit one person once. Confirm the guest’s details before proceeding."
                      : action === "revoke"
                        ? "The ticket will no longer be valid for entry. The guest will be notified."
                        : "The guest’s ticket will become valid again and a new email will be queued."}
                  </p>
                  {action !== "checkin" && (
                    <label className={adminField}>
                      Reason (optional)
                      <textarea
                        rows={2}
                        maxLength={256}
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        disabled={busy}
                      />
                    </label>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      className={
                        action === "revoke" ? adminDangerButton : adminButton
                      }
                      onClick={() => void confirm()}
                    >
                      {busy
                        ? "Confirming…"
                        : action === "checkin"
                          ? "Confirm check-in"
                          : action === "revoke"
                            ? "Confirm revoke"
                            : "Confirm reissue"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className={adminSecondaryButton}
                      onClick={() => setAction(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </ResourceState>
      </div>
    </Modal>
  );
}
