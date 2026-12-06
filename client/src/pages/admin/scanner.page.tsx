import { useCallback, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeading } from "../../components/admin";
import TicketDetails from "../../components/admin/ticketdetails.component";
import TicketScanner from "../../components/admin/ticketscanner.component";
import Reveal from "../../components/reveal.component";
import { adminButton, adminFeedbackError, adminField, adminSecondaryButton } from "../../lib/admin-styles";
import { readTicketReference, type TicketReference } from "../../lib/qr-ticket";

export default function ScannerPage() {
  const [ticket, setTicket] = useState<TicketReference | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const openTicket = useCallback((value: string, manual = false) => {
    const reference = readTicketReference(value, window.location.origin, manual);
    setError(reference ? "" : "This is not a valid Sunsowt ticket QR code. Scan the current ticket email or account QR. For an explicit staff lookup, enter the ticket ID below.");
    if (reference) setTicket(reference);
  }, []);
  return (
    <>
      <PageHeading eyebrow="At the door" title="Scan & verify" description="Scan tickets, confirm each guest, and admit them securely.">
        <Link to="/admin/tickets" className={adminSecondaryButton}><ArrowLeft size={15} aria-hidden="true" />Ticket desk</Link>
      </PageHeading>
      {error && <p role="alert" className={adminFeedbackError}>{error}</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)]">
        {!ticket && <TicketScanner onRead={openTicket} />}
        <Reveal as="section" immediate delay={0.08} className="rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="manual-ticket-heading">
          <h2 id="manual-ticket-heading" className="font-display text-lg text-foreground">Enter a ticket instead</h2>
          <p className="mt-2 text-xs leading-relaxed text-subtle">Paste a verification link, or enter a ticket ID for a manual staff lookup. Verify the guest’s identity when using a manual lookup.</p>
          <form className="mt-5 flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); openTicket(value, true); }}>
            <label className={adminField}>Ticket ID or verification link<input value={value} onChange={(event) => setValue(event.target.value)} maxLength={2048} autoComplete="off" autoCapitalize="off" spellCheck={false} required placeholder="Paste ticket ID or verification link" /></label>
            <button type="submit" className={`${adminButton} self-start`}>Review ticket</button>
          </form>
          <div className="mt-7 flex items-start gap-3 rounded-xl bg-surface-muted p-4 text-xs leading-relaxed text-subtle"><ShieldCheck size={19} className="mt-0.5 shrink-0 text-deep-primary" aria-hidden="true" /><p>Scanning only opens the ticket details. Admission happens after you confirm check-in. Used, revoked, unpaid, and unavailable tickets cannot be admitted.</p></div>
        </Reveal>
      </div>
      {ticket && <TicketDetails key={`${ticket.id}:${ticket.version}`} id={ticket.id} version={ticket.version} signature={ticket.signature} onClose={() => setTicket(null)} onUpdated={() => undefined} />}
    </>
  );
}
