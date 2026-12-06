import { useState } from "react";
import { Check, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { api, ApiError, errorMessage, jsonBody, type AccountTicket } from "../lib/api";
import { captureTicketClaim, clearTicketClaim } from "../lib/ticket-claim";
import { getResourceRevision, getResourceScope, rememberResource } from "../lib/resource-cache";
import { cardSurface, feedbackError, feedbackSuccess } from "../lib/ui-styles";
import Reveal from "../components/reveal.component";

export default function TicketClaimPage() {
  const { user, status, refresh, signOut, error: authError } = useAuth();
  const [token, setToken] = useState(captureTicketClaim);
  const [accepted, setAccepted] = useState<{ ticket: AccountTicket; updatedAt: number; scope: number; revision: number } | null>(null);
  const ticket = accepted?.scope === getResourceScope() ? accepted.ticket : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const switchAccount = async () => {
    setError("");
    try { await signOut(); } catch (error) { setError(errorMessage(error)); }
  };
  const accept = async () => {
    if (!token || busy) return;
    setBusy(true);
    setError("");
    const scope = getResourceScope();
    try {
      const result = await api<AccountTicket>("/users/claim-ticket", jsonBody({ token }));
      if (scope !== getResourceScope()) return;
      clearTicketClaim(token);
      setToken("");
      setAccepted({ ticket: result, updatedAt: Date.now(), scope, revision: getResourceRevision() });
    } catch (error) {
      setError(errorMessage(error));
      if (error instanceof ApiError && [400, 410].includes(error.status)) { clearTicketClaim(token); setToken(""); }
    } finally {
      setBusy(false);
    }
  };
  const next = encodeURIComponent("/tickets/claim");
  return (
    <section className="page-shell section-space">
      <div className={`${cardSurface} mx-auto max-w-lg rounded-3xl p-6 sm:p-9`}>
        <Reveal immediate>
          <Ticket size={28} className="text-deep-primary" aria-hidden="true" />
          <h1 className="mt-5 font-display text-2xl leading-tight tracking-tight">{ticket ? "Your ticket is ready." : "A ticket with your name on it."}</h1>
        </Reveal>
        {ticket ? <>
          <p role="status" className={`${feedbackSuccess} mt-5 flex items-start gap-2 rounded-xl border p-4 text-sm leading-6`}><Check size={18} className="mt-1 shrink-0" aria-hidden="true" />{ticket.event_title} has been added to your account.</p>
          <Link to={`/account/tickets/${ticket.ticket_id}`} onClick={() => accepted && rememberResource(`/users/my-tickets/${encodeURIComponent(ticket.ticket_id)}`, ticket, accepted.updatedAt, accepted.scope, accepted.revision)} className="button-primary mt-6 w-full">View my ticket</Link>
          <Link to="/account" className="mt-3 inline-flex min-h-11 w-full items-center justify-center text-xs text-subtle">My tickets</Link>
        </> : <>
          <p className="mt-4 text-sm leading-7 text-subtle">Add the ticket to your Sunsowt account to keep its QR code close. Use the same email address that received the invitation.</p>
          {!token && <p className="mt-5 rounded-xl bg-surface-muted p-4 text-xs leading-6">Open the ticket link from your email. This saved invitation may have expired; reopen the email to continue.</p>}
          {token && status === "loading" && <p role="status" className="mt-5 text-sm text-subtle">Checking your account…</p>}
          {token && status === "anonymous" && <div className="mt-6 flex flex-wrap gap-3"><Link to={`/auth/login?next=${next}`} className="button-primary">Sign in to continue</Link><Link to={`/auth/sign-up?next=${next}`} className="button-secondary">Create an account</Link></div>}
          {token && status === "unavailable" && <div className="mt-5"><p role="alert" className="text-xs leading-6 text-subtle">{authError}</p><button type="button" onClick={() => void refresh()} className="button-secondary mt-4">Try again</button></div>}
          {token && status === "authenticated" && <div className="mt-6"><p className="break-all rounded-xl bg-surface-muted p-4 text-xs leading-6">Signed in as <strong>{user?.email}</strong>. This must match the recipient email.</p><button type="button" disabled={busy} onClick={() => void accept()} className="button-primary mt-5 w-full disabled:opacity-50">{busy ? "Adding ticket…" : "Add ticket to my account"}</button><button type="button" disabled={busy} onClick={() => void switchAccount()} className="mt-3 min-h-11 w-full text-xs text-subtle disabled:opacity-50">Use another account</button></div>}
          {error && <p role="alert" className={`${feedbackError} mt-4 rounded-xl border p-4 text-xs leading-6`}>{error}</p>}
          <p className="mt-6 text-xs leading-6 text-subtle">You can also use the private QR code in your email for entry without an account. Each ticket admits one guest.</p>
        </>}
      </div>
    </section>
  );
}
