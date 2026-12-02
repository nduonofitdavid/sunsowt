import { useState, type FormEvent } from "react";
import { api, errorMessage, jsonBody, type AccountTicket } from "../lib/api";
import { feedbackError, feedbackSuccess } from "../lib/ui-styles";

export default function TicketRecipient({ ticket, orderId, buyerEmail, onSaved }: { ticket: AccountTicket; orderId: string; buyerEmail: string; onSaved: (ticket: AccountTicket) => void }) {
  const heldByBuyer = ticket.attendee_email?.toLowerCase() === buyerEmail.toLowerCase();
  const [email, setEmail] = useState(heldByBuyer ? "" : ticket.attendee_email || "");
  const [firstname, setFirstname] = useState(heldByBuyer ? "" : ticket.attendee_firstname || "");
  const [lastname, setLastname] = useState(heldByBuyer ? "" : ticket.attendee_lastname || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const updated = await api<AccountTicket>(`/users/my-orders/${encodeURIComponent(orderId)}/tickets/${encodeURIComponent(ticket.ticket_id)}/recipient`, {
        ...jsonBody({ email: email.trim() || null, firstname: firstname.trim() || null, lastname: lastname.trim() || null }),
        method: "PATCH",
      });
      const unchanged = updated.attendee_email?.toLowerCase() === ticket.attendee_email?.toLowerCase() && updated.attendee_firstname === ticket.attendee_firstname && updated.attendee_lastname === ticket.attendee_lastname;
      setMessage(unchanged ? "Already saved. Use Resend email to send another copy." : email.trim() ? "Recipient saved. Their individual ticket email has been queued." : "This ticket is kept with your purchase.");
      onSaved(updated);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={save} className="mt-4 border-t border-line pt-4">
      <p className="text-xs leading-6 text-subtle">Send this pass to a guest, or leave the email blank to keep it yourself. Guests can use the emailed QR code or accept the ticket into an account with the same email.</p>
      <label className="mt-3 block text-xs font-medium">Guest email <span className="font-normal text-subtle">(optional)</span>
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} autoComplete="off" className="field-input mt-2 text-sm" placeholder="guest@example.com" disabled={busy} />
      </label>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-xs">First name <span className="text-subtle">(optional)</span><input value={firstname} onChange={(event) => setFirstname(event.target.value)} maxLength={100} autoComplete="off" className="field-input mt-2 text-sm" disabled={busy} /></label>
        <label className="block text-xs">Last name <span className="text-subtle">(optional)</span><input value={lastname} onChange={(event) => setLastname(event.target.value)} maxLength={100} autoComplete="off" className="field-input mt-2 text-sm" disabled={busy} /></label>
      </div>
      <button type="submit" disabled={busy} className="button-primary mt-4 text-xs disabled:opacity-50">{busy ? "Saving…" : email.trim() ? "Save recipient" : "Keep with my tickets"}</button>
      {message && <p role="status" className={`${feedbackSuccess} mt-3 rounded-xl border p-3 text-xs leading-5`}>{message}</p>}
      {error && <p role="alert" className={`${feedbackError} mt-3 rounded-xl border p-3 text-xs leading-5`}>{error}</p>}
    </form>
  );
}
