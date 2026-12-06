import { useEffect, useState } from "react";
import { CheckCircle2, ScanLine } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import { api, errorMessage, formatDate } from "../lib/api";
import { usePageTitle } from "../hooks/usePageTitle";
import { readTicketReference } from "../lib/qr-ticket";
import NotFound from "./notfound.page";
import { cardSurface, feedbackError, feedbackSuccess, feedbackWarning } from "../lib/ui-styles";
import Reveal from "../components/reveal.component";

interface AdmissionTicket {
  id: string;
  delivery_version: number;
  event_id: string;
  event_title: string;
  event_start_date: string;
  event_end_date: string;
  location: string;
  ticket_type: string;
  attendee_firstname: string | null;
  attendee_lastname: string | null;
  attendee_email: string | null;
  already_used: boolean;
  revoked: boolean;
  checked_in_at: string | null;
  is_event_active: boolean;
  is_payment_successful: boolean;
}

function CheckInTicket({ id, version, signature }: { id: string; version: number; signature: string | null }) {
  const {
    data: ticket,
    loading,
    error,
    errorStatus,
    reload,
  } = useApiResource<AdmissionTicket>(
    `/admin/tickets/${encodeURIComponent(id)}?version=${version}${signature ? `&sig=${encodeURIComponent(signature)}` : ""}`,
  );
  usePageTitle(ticket ? `${ticket.event_title} · Verify admission` : undefined);
  const [busy, setBusy] = useState(false);
  const [checkInError, setCheckInError] = useState("");
  const [checkedInAt, setCheckedInAt] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const eventEnded = ticket
    ? new Date(ticket.event_end_date).getTime() <= now
    : false;
  const unavailable = ticket
    ? !ticket.is_event_active || !ticket.is_payment_successful || eventEnded
    : true;
  const confirm = async () => {
    if (
      !ticket ||
      busy ||
      ticket.already_used ||
      ticket.revoked ||
      checkedInAt ||
      unavailable
    )
      return;
    setBusy(true);
    setCheckInError("");
    try {
      const result = await api<{ checked_in_at: string }>(
        `/admin/verify-ticket/${encodeURIComponent(ticket.id)}?version=${ticket.delivery_version}${signature ? `&sig=${encodeURIComponent(signature)}` : ""}`,
        { method: "POST" },
      );
      setCheckedInAt(result.checked_in_at);
    } catch (error) {
      setCheckInError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  if (errorStatus === 404) return <NotFound title="This ticket couldn’t be found." message="Ask the guest to open the QR code in their Sunsowt account, or return to the scanner to verify another ticket." backTo="/admin/scan" backLabel="Scan another ticket" />;
  return (
    <section className="page-shell section-space">
      <div className={`${cardSurface} mx-auto max-w-lg rounded-3xl p-6 sm:p-9`}>
        <Reveal immediate>
          <ScanLine
            size={30}
            className="mb-6 text-deep-primary"
            aria-hidden="true"
          />
          <p className="eyebrow mb-4">Staff admission</p>
          <h1 className="section-heading">
            {checkedInAt ? "Guest checked in." : "Check a guest in."}
          </h1>
          <p className="muted mt-4 text-xs">
            Only authorized Sunsowt staff can check in a ticket. Opening this page
            does not mark it as used.
          </p>
        </Reveal>
        {loading && (
          <p role="status" className="muted mt-6 text-sm">
            Checking staff access and loading this ticket…
          </p>
        )}
        {error && (
          <div className="mt-6">
            <p role="alert" className="text-sm leading-6">
              {error}
            </p>
            <button
              type="button"
              onClick={reload}
              className="button-secondary mt-5"
            >
              Try again
            </button>
            <p className="muted mt-4 text-xs">
              Ticket holders can find their own QR codes in{" "}
              <Link
                to="/account"
                className="text-deep-primary underline underline-offset-4"
              >
                My tickets
              </Link>
              . Contact the event team if you need staff access.
            </p>
          </div>
        )}
        {ticket && (
          <>
            <dl className="mt-7 space-y-5 text-sm">
              <div>
                <dt className="text-xs text-subtle">Guest</dt>
                <dd className="mt-1.5 font-display">
                  {ticket.attendee_firstname || "Guest"}{" "}
                  {ticket.attendee_lastname}
                  <span className="mt-1 block break-all text-xs text-subtle">
                    {ticket.attendee_email}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-subtle">Event</dt>
                <dd className="mt-1.5 font-display">
                  {ticket.event_title}
                  <span className="muted mt-1 block text-xs">
                    {formatDate(ticket.event_start_date)}
                    <br />
                    {ticket.location}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-subtle">Admission</dt>
                <dd className="mt-1.5 font-display">
                  {ticket.ticket_type} · 1 person
                </dd>
              </div>
              <div>
                <dt className="text-xs text-subtle">Ticket ID</dt>
                <dd className="mt-1.5 break-all font-display text-xs">
                  {ticket.id}
                </dd>
              </div>
            </dl>
            {checkedInAt ? (
              <p
                role="status"
                className={`${feedbackSuccess} mt-7 flex items-start gap-3 rounded-xl border p-4 text-sm leading-6`}
              >
                <CheckCircle2
                  size={20}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                Admission confirmed at {formatDate(checkedInAt)}.
              </p>
            ) : ticket.revoked ? (
              <p
                role="alert"
                className={`${feedbackError} mt-7 rounded-xl border p-4 text-sm`}
              >
                This ticket has been revoked. Do not admit using this ticket.
              </p>
            ) : ticket.already_used ? (
              <p
                role="alert"
                className={`${feedbackWarning} mt-7 rounded-xl border p-4 text-sm leading-6`}
              >
                This ticket has already been checked in
                {ticket.checked_in_at
                  ? ` at ${formatDate(ticket.checked_in_at)}`
                  : ""}
                . Each ticket admits one person once.
              </p>
            ) : unavailable ? (
              <p
                role="alert"
                className={`${feedbackError} mt-7 rounded-xl border p-4 text-sm leading-6`}
              >
                {!ticket.is_payment_successful
                  ? "This ticket does not have a confirmed payment."
                  : eventEnded
                    ? "This event has ended."
                    : "This event is currently inactive."}{" "}
                Admission is unavailable.
              </p>
            ) : (
              <>
                <p className="muted mt-7 text-xs">
                  Confirm the guest and event before continuing. This action
                  uses the ticket for one admission.
                </p>
                {checkInError && (
                  <p
                    role="alert"
                    className={`${feedbackError} mt-5 rounded-xl border p-4 text-sm leading-6`}
                  >
                    {checkInError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void confirm()}
                  disabled={busy}
                  className="button-primary mt-5 w-full disabled:opacity-60"
                >
                  {busy ? "Confirming admission…" : "Confirm guest check-in"}
                </button>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default function CheckInPage() {
  const location = useLocation();
  const reference = readTicketReference(location.pathname + location.search + location.hash, window.location.origin);
  if (!reference || reference.version === null) return <NotFound title="This ticket link isn’t valid." message="Scan the current QR code on the guest’s Sunsowt ticket, or use the staff scanner for a manual lookup." backTo="/admin/scan" backLabel="Open ticket scanner" />;
  return <CheckInTicket key={`${reference.id}:${reference.version}`} id={reference.id} version={reference.version} signature={reference.signature} />;
}
