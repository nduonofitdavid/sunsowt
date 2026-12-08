import { useEffect, useState } from "react";
import { ArrowLeft, Download, Mail, MapPin, Ticket } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import { api, apiBlob, errorMessage, formatDate, formatMoney } from "../lib/api";
import type { AccountTicket } from "../lib/api";
import { ticketStatuses } from "../lib/ticket-status";
import { cardSurface, feedbackError, feedbackSuccess } from "../lib/ui-styles";
import { usePageTitle } from "../hooks/usePageTitle";
import { isResourceId } from "../lib/resource-id";
import NotFound from "./notfound.page";
import Reveal from "../components/reveal.component";
import ResourceRefresh from "../components/resourcerefresh.component";

function TicketDetails({ id }: { id: string }) {
  const {data: ticket, loading, error, errorStatus, reload, scope} = useApiResource<AccountTicket>(`/users/my-tickets/${encodeURIComponent(id)}`, { maxAge: 15_000 });
  usePageTitle(ticket ? `${ticket.event_title} · Your ticket` : undefined);
  const [qr, setQr] = useState({ key: "", image: "", error: "" });
  const [qrAttempt, setQrAttempt] = useState(0);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMessage, setEmailMessage] = useState("");
  const [emailError, setEmailError] = useState("");
  const ticketId = ticket?.ticket_id;
  const ticketStatus = ticket?.status;
  const qrKey = `${scope}:${ticketId}:${ticketStatus}:${qrAttempt}`;
  const image = qr.key === qrKey ? qr.image : "";
  const qrError = qr.key === qrKey ? qr.error : "";
  const refreshTicket = () => {
    reload();
    setQrAttempt((value) => value + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    if (ticketId && ticketStatus === "issued") {
      void Promise.resolve().then(async () => {
        if (controller.signal.aborted) return;
        return apiBlob(`/users/my-tickets/${encodeURIComponent(ticketId)}/qr`, controller.signal);
      })
      .then((blob) => {
        if (blob && !controller.signal.aborted) {
          objectUrl = URL.createObjectURL(blob);
          setQr({ key: qrKey, image: objectUrl, error: "" });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setQr({ key: qrKey, image: "", error: errorMessage(error) });
      });
    }

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ticketId, ticketStatus, qrKey]);

  const resend = async () => {
    if (!ticketId || emailBusy) return;
    setEmailBusy(true);
    setEmailError("");
    setEmailMessage("");

    try {
      const result = await api<{ detail: string }>(`/users/resend-ticket?ticket_id=${encodeURIComponent(ticketId)}`, { method: "POST" });
      setEmailMessage(result.detail);
    } catch (error) {
      setEmailError(errorMessage(error));
    } finally {
      setEmailBusy(false);
    }
  };

  if (errorStatus === 404) return <NotFound title="We couldn’t find this ticket." message="This ticket isn’t available in your account. Open My tickets to see your purchases and available tickets." backTo="/account" backLabel="My tickets" />;
  return (
    <section className="page-shell section-space">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={ticket ? `/account/orders/${ticket.transaction_id}` : "/account"}
          className="inline-flex min-h-11 items-center gap-2 font-display text-sm text-subtle"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          {ticket ? "All tickets in this purchase" : "My tickets"}
        </Link>
        <ResourceRefresh loading={loading} onRefresh={refreshTicket} label="Refresh ticket details and QR code" />
      </div>
      {loading && (
        <p role="status" className="muted py-10 text-sm">
          Opening your ticket…
        </p>
      )}
      {error && (
        <div className={`${cardSurface} rounded-2xl p-6`}>
          <h1 className="text-xl">We couldn’t open this ticket.</h1>
          <p role="alert" className="muted mt-3 text-sm">
            {error}
          </p>
          <button
            type="button"
            onClick={reload}
            className="button-primary mt-5"
          >
            Try again
          </button>
        </div>
      )}
      {ticket && (
        <div
          className={`${cardSurface} mx-auto grid max-w-5xl overflow-hidden rounded-3xl lg:grid-cols-[1fr_340px]`}
        >
          <Reveal immediate>
            <img
              src={ticket.event_image}
              alt=""
              className="aspect-[16/8] w-full object-cover"
            />
            <div className="p-6 sm:p-9">
              <p className="eyebrow mb-4">{ticketStatuses[ticket.status]}</p>
              <h1 className="section-heading">{ticket.event_title}</h1>
              <p className="mt-4 inline-flex items-start gap-2 text-sm leading-6">
                <MapPin
                  size={18}
                  className="mt-0.5 shrink-0 text-deep-primary"
                  aria-hidden="true"
                />
                {ticket.location}
              </p>
              <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-subtle">Starts</dt>
                  <dd className="mt-1.5 font-display">
                    {formatDate(ticket.start_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-subtle">Ends</dt>
                  <dd className="mt-1.5 font-display">
                    {formatDate(ticket.end_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-subtle">Ticket</dt>
                  <dd className="mt-1.5 font-display">
                    {ticket.ticket_type} · 1 admission
                  </dd>
                </div>
                {ticket.total_price !== null && <div>
                  <dt className="text-xs text-subtle">Price</dt>
                  <dd className="mt-1.5 font-display">
                    {formatMoney(ticket.total_price)}
                  </dd>
                </div>}
                <div className="sm:col-span-2">
                  <dt className="text-xs text-subtle">Ticket holder</dt>
                  <dd className="mt-1.5 break-words font-display">
                    {ticket.attendee_firstname} {ticket.attendee_lastname}
                    <span className="mt-1 block break-all text-xs text-subtle">
                      {ticket.attendee_email}
                    </span>
                  </dd>
                </div>
              </dl>
              <p className="mt-7 break-all text-[10px] leading-5 text-subtle">
                Ticket ID: {ticket.ticket_id}
                {ticket.transaction_reference && <><br />Payment reference: {ticket.transaction_reference}</>}
              </p>
            </div>
          </Reveal>
          <aside className="flex flex-col items-center justify-center bg-surface-muted p-6 text-center sm:p-9">
            <Ticket
              size={25}
              className="mb-5 text-deep-primary"
              aria-hidden="true"
            />
            <h2 className="text-xl">
              {ticket.status === "issued"
                ? "Your way in."
                : ticketStatuses[ticket.status]}
            </h2>
            {ticket.status === "issued" ? (
              <>
                <p className="muted mt-3 text-xs">
                  Show this QR code at the entrance. Keep it private; each
                  ticket can be checked in once.
                </p>
                {image ? (
                  <>
                    <img
                      src={image}
                      alt="Your private ticket QR code for entry"
                      width={260}
                      height={260}
                      className="mt-6 w-full max-w-[260px] rounded-xl bg-white p-2"
                    />
                    <a
                      href={image}
                      download={`sunsowt-ticket-${ticket.ticket_id}.png`}
                      className="button-secondary mt-6 w-full text-xs"
                    >
                      <Download size={16} aria-hidden="true" />
                      Download QR code
                    </a>
                    <button
                      type="button"
                      onClick={() => void resend()}
                      disabled={emailBusy}
                      className="button-secondary mt-3 w-full text-xs disabled:opacity-60"
                    >
                      <Mail size={16} aria-hidden="true" />
                      {emailBusy ? "Queueing email…" : "Email this ticket"}
                    </button>
                    {emailMessage && (
                      <p role="status" className={`${feedbackSuccess} mt-3 rounded-xl border p-4 text-xs leading-6`}>
                        {emailMessage}
                      </p>
                    )}
                    {emailError && (
                      <p
                        role="alert"
                        className={`${feedbackError} mt-3 rounded-xl border p-4 text-xs leading-6`}
                      >
                        {emailError}
                      </p>
                    )}
                  </>
                ) : qrError ? (
                  <div className="mt-6">
                    <p role="alert" className="text-xs leading-6">
                      {qrError}
                    </p>
                    <button
                      type="button"
                      onClick={refreshTicket}
                      className="button-primary mt-4 text-xs"
                    >
                      Load QR code again
                    </button>
                  </div>
                ) : (
                  <p role="status" className="muted mt-8 text-xs">
                    Loading your secure QR code…
                  </p>
                )}
              </>
            ) : (
              <p className="muted mt-3 text-xs">
                {ticket.status === "used"
                  ? `This ticket has already been checked in${ticket.checked_in_at ? ` on ${formatDate(ticket.checked_in_at)}` : ""}.`
                  : ticket.status === "expired"
                    ? "This event has ended. Your ticket remains here for your records."
                    : ticket.status === "unavailable"
                      ? "This event is currently unavailable. Contact the event team for updates."
                      : "This ticket is no longer valid for entry. Contact us if you need help."}
              </p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}

export default function TicketPage() {
  const { id } = useParams();
  if (!isResourceId(id)) return <NotFound title="We couldn’t find this ticket." message="Check the ticket link, or open your account to view your tickets." backTo="/account" backLabel="My tickets" />;
  return <TicketDetails key={id} id={id || ""} />;
}
