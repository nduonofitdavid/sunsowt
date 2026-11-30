import { useEffect, useState } from "react";
import { ArrowLeft, Download, MapPin, Ticket } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import { apiBlob, errorMessage, formatDate, formatMoney } from "../lib/api";
import type { AccountTicket } from "../lib/api";
import { ticketStatuses } from "./account.page";

export default function TicketPage() {
  const { id } = useParams();
  const {
    data: ticket,
    loading,
    error,
    reload,
  } = useApiResource<AccountTicket>(
    `/users/my-tickets/${encodeURIComponent(id || "")}`,
  );
  const [image, setImage] = useState("");
  const [qrError, setQrError] = useState("");
  const [qrAttempt, setQrAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    setImage("");
    setQrError("");
    if (ticket?.status === "issued") {
      apiBlob(
        `/users/my-tickets/${encodeURIComponent(ticket.ticket_id)}/qr`,
        controller.signal,
      )
        .then((blob) => {
          if (!controller.signal.aborted) {
            objectUrl = URL.createObjectURL(blob);
            setImage(objectUrl);
          }
        })
        .catch((error) => {
          if (!controller.signal.aborted) setQrError(errorMessage(error));
        });
    }
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ticket, qrAttempt]);
  return (
    <section className="page-shell section-space">
      <Link
        to="/account"
        className="mb-8 inline-flex min-h-11 items-center gap-2 font-display text-sm text-ink/65"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        My tickets
      </Link>
      {loading && (
        <p role="status" className="muted py-10 text-sm">
          Opening your ticket…
        </p>
      )}
      {error && (
        <div className="rounded-2xl bg-white p-6">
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
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white lg:grid-cols-[1fr_340px]">
          <div>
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
                  <dt className="text-xs text-ink/55">Starts</dt>
                  <dd className="mt-1.5 font-display">
                    {formatDate(ticket.start_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink/55">Ends</dt>
                  <dd className="mt-1.5 font-display">
                    {formatDate(ticket.end_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink/55">Ticket</dt>
                  <dd className="mt-1.5 font-display">
                    {ticket.ticket_type} · 1 admission
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink/55">Price</dt>
                  <dd className="mt-1.5 font-display">
                    {formatMoney(ticket.total_price)}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-ink/55">Ticket holder</dt>
                  <dd className="mt-1.5 break-words font-display">
                    {ticket.attendee_firstname} {ticket.attendee_lastname}
                    <span className="mt-1 block break-all text-xs text-ink/60">
                      {ticket.attendee_email}
                    </span>
                  </dd>
                </div>
              </dl>
              <p className="mt-7 break-all text-[10px] leading-5 text-ink/50">
                Ticket ID: {ticket.ticket_id}
                <br />
                Payment reference: {ticket.transaction_reference}
              </p>
            </div>
          </div>
          <aside className="flex flex-col items-center justify-center bg-[#efede6] p-6 text-center sm:p-9">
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
                  </>
                ) : qrError ? (
                  <div className="mt-6">
                    <p role="alert" className="text-xs leading-6">
                      {qrError}
                    </p>
                    <button
                      type="button"
                      onClick={() => setQrAttempt((value) => value + 1)}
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
