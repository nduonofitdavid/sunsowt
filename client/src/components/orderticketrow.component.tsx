import { useState } from "react";
import { ChevronDown, Mail, QrCode } from "lucide-react";
import { Link } from "react-router-dom";
import { api, errorMessage, type AccountTicket } from "../lib/api";
import { ticketStatuses } from "../lib/ticket-status";
import { rememberResource } from "../lib/resource-cache";
import { cardSurface, feedbackError, feedbackSuccess } from "../lib/ui-styles";
import TicketRecipient from "./ticketrecipient.component";

export default function OrderTicketRow({ ticket, updatedAt, scope, revision, orderId, buyerEmail, isBuyer, index, onSaved }: { ticket: AccountTicket; updatedAt: number; scope: number; revision: number; orderId: string; buyerEmail: string; isBuyer: boolean; index: number; onSaved: (ticket: AccountTicket) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const resend = async () => {
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await api<{ detail: string }>(`/users/resend-ticket?ticket_id=${encodeURIComponent(ticket.ticket_id)}`, { method: "POST" });
      setMessage(result.detail);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <details className={`${cardSurface} group rounded-2xl`}>
      <summary className="flex min-h-20 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden sm:p-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted font-display text-xs text-subtle">{String(ticket.sequence_number || index + 1).padStart(2, "0")}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{[ticket.attendee_firstname, ticket.attendee_lastname].filter(Boolean).join(" ") || (ticket.attendee_email && ticket.attendee_email.toLowerCase() !== buyerEmail.toLowerCase() ? "Guest ticket" : "Your ticket")}</span>
          <span className="mt-1 block truncate text-[11px] text-subtle">{ticket.attendee_email || "Kept with this purchase"}</span>
        </span>
        <span className="shrink-0 text-[10px] text-subtle">{ticketStatuses[ticket.status]}</span>
        <ChevronDown size={16} className="shrink-0 text-subtle transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="rounded-b-2xl bg-surface-muted px-4 pb-5 pt-4 sm:px-5">
        <p className="text-xs leading-6 text-subtle">{ticket.ticket_type} · One admission{ticket.recipient_claimed ? " · Accepted by recipient" : ""}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link to={`/account/tickets/${ticket.ticket_id}`} onClick={() => rememberResource(`/users/my-tickets/${encodeURIComponent(ticket.ticket_id)}`, ticket, updatedAt, scope, revision)} className="button-secondary text-xs"><QrCode size={15} aria-hidden="true" />View ticket</Link>
          {ticket.status === "issued" && <button type="button" disabled={busy} onClick={() => void resend()} className="button-secondary text-xs disabled:opacity-50"><Mail size={15} aria-hidden="true" />{busy ? "Queueing…" : "Resend email"}</button>}
        </div>
        {message && <p role="status" className={`${feedbackSuccess} mt-3 rounded-xl border p-3 text-xs leading-5`}>{message}</p>}
        {error && <p role="alert" className={`${feedbackError} mt-3 rounded-xl border p-3 text-xs leading-5`}>{error}</p>}
        {isBuyer && ticket.can_assign && <TicketRecipient ticket={ticket} orderId={orderId} buyerEmail={buyerEmail} onSaved={onSaved} />}
        {isBuyer && !ticket.can_assign && <p className="mt-4 text-xs leading-6 text-subtle">{ticket.recipient_claimed ? "This guest has accepted their ticket. Its recipient can no longer be changed." : "The recipient can only be changed while this ticket is available for entry."}</p>}
      </div>
    </details>
  );
}
