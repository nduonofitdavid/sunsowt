import { useCallback, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeading } from "../../components/admin";
import TicketDetails from "../../components/admin/ticketdetails.component";
import TicketScanner from "../../components/admin/ticketscanner.component";
import { adminButton, adminFeedbackError, adminField, adminSecondaryButton } from "../../lib/admin-styles";
import { readTicketId } from "../../lib/qr-ticket";

export default function ScannerPage() {
  const [ticket, setTicket] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const openTicket = useCallback((value: string) => {
    const id = readTicketId(value, window.location.origin);
    setError(id ? "" : "This is not a valid Sunsowt ticket. Scan a ticket QR code, or enter its ticket ID or verification link from this website.");
    if (id) setTicket(id);
  }, []);
  return (
    <>
      <PageHeading eyebrow="At the door" title="Scan & verify" description="Scan tickets, confirm each guest, and admit them securely.">
        <Link to="/admin/tickets" className={adminSecondaryButton}><ArrowLeft size={15} aria-hidden="true" />Ticket desk</Link>
      </PageHeading>
      {error && <p role="alert" className={adminFeedbackError}>{error}</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)]">
        {!ticket && <TicketScanner onRead={openTicket} />}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="manual-ticket-heading">
          <h2 id="manual-ticket-heading" className="font-display text-lg text-foreground">Enter a ticket instead</h2>
          <p className="mt-2 text-xs leading-relaxed text-subtle">Use the ticket ID or paste a Sunsowt verification link if the QR code cannot be read.</p>
          <form className="mt-5 flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); openTicket(value); }}>
            <label className={adminField}>Ticket ID or verification link<input value={value} onChange={(event) => setValue(event.target.value)} maxLength={2048} autoComplete="off" autoCapitalize="off" spellCheck={false} required placeholder="Paste ticket ID or verification link" /></label>
            <button type="submit" className={`${adminButton} self-start`}>Review ticket</button>
          </form>
          <div className="mt-7 flex items-start gap-3 rounded-xl bg-surface-muted p-4 text-xs leading-relaxed text-subtle"><ShieldCheck size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><p>Scanning only opens the ticket details. Admission happens after you confirm check-in. Used, revoked, unpaid, and unavailable tickets cannot be admitted.</p></div>
        </section>
      </div>
      {ticket && <TicketDetails key={ticket} id={ticket} onClose={() => setTicket(null)} onUpdated={() => undefined} />}
    </>
  );
}
