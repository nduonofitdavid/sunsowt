import { useState } from "react";
import { CheckCircle2, ScanLine } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import { api, errorMessage, formatDate } from "../lib/api";

interface AdmissionTicket {
  id: string;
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

function CheckInTicket({ id }: { id: string }) {
  const {
    data: ticket,
    loading,
    error,
    reload,
  } = useApiResource<AdmissionTicket>(
    `/admin/tickets/${encodeURIComponent(id)}`,
  );
  const [busy, setBusy] = useState(false);
  const [checkInError, setCheckInError] = useState("");
  const [checkedInAt, setCheckedInAt] = useState<string | null>(null);
  const eventEnded = ticket
    ? new Date(ticket.event_end_date).getTime() <= Date.now()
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
        `/admin/verify-ticket/${encodeURIComponent(ticket.id)}`,
        { method: "POST" },
      );
      setCheckedInAt(result.checked_in_at);
    } catch (error) {
      setCheckInError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="page-shell section-space">
      <div className="mx-auto max-w-lg rounded-3xl bg-white p-6 sm:p-9">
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
                <dt className="text-xs text-ink/55">Guest</dt>
                <dd className="mt-1.5 font-display">
                  {ticket.attendee_firstname || "Guest"}{" "}
                  {ticket.attendee_lastname}
                  <span className="mt-1 block break-all text-xs text-ink/60">
                    {ticket.attendee_email}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink/55">Event</dt>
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
                <dt className="text-xs text-ink/55">Admission</dt>
                <dd className="mt-1.5 font-display">
                  {ticket.ticket_type} · 1 person
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink/55">Ticket ID</dt>
                <dd className="mt-1.5 break-all font-display text-xs">
                  {ticket.id}
                </dd>
              </div>
            </dl>
            {checkedInAt ? (
              <p
                role="status"
                className="mt-7 flex items-start gap-3 rounded-xl bg-green-50 p-4 text-sm leading-6 text-green-900"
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
                className="mt-7 rounded-xl bg-red-50 p-4 text-sm text-red-800"
              >
                This ticket has been revoked. Do not admit using this ticket.
              </p>
            ) : ticket.already_used ? (
              <p
                role="alert"
                className="mt-7 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900"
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
                className="mt-7 rounded-xl bg-red-50 p-4 text-sm leading-6 text-red-800"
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
                    className="mt-5 rounded-xl bg-red-50 p-4 text-sm leading-6 text-red-800"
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
  const { id } = useParams();
  return <CheckInTicket key={id} id={id || ""} />;
}
