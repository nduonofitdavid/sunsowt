import Reveal from "../../components/reveal.component";
import { useState } from "react";
import { ArrowUpRight, ScanLine } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useApiResource } from "../../hooks/useApiResource";
import { adminQuery } from "../../lib/admin-api";
import type { AdminEvent, AdminTicket } from "../../lib/admin-api";
import { adminInput, adminButton, adminPanel, adminTable, adminTableWrap, adminTextLink, } from "../../lib/admin-styles";
import TicketDetails from "../../components/admin/ticketdetails.component";
import { PageHeading, Pagination, ResourceState, SearchForm, StatusBadge, } from "../../components/admin";

const pageSize = 20;
type TicketPage = {
  total: number;
  offset: number;
  limit: number;
  tickets: AdminTicket[];
};

export default function TicketsPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const [status, setStatus] = useState("");
  const [eventId, setEventId] = useState("");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const activeId = selected || params.get("ticket");
  const tickets = useApiResource<TicketPage>(
    adminQuery("operations/tickets", {
      search,
      status,
      event_id: eventId,
      offset,
      limit: pageSize,
    }),
  );
  const events = useApiResource<AdminEvent[]>("/admin/events?limit=100");
  const close = () => {
    setSelected(null);
    if (params.has("ticket")) setParams({}, { replace: true });
  };
  return (
    <>
      <PageHeading
        eyebrow="Good people. Smooth entry."
        title="Tickets & entry"
        description="Find your guests, check their tickets, and keep the door moving."
      >
        <Link to="/admin/scan" className={adminButton}>
          <ScanLine size={16} aria-hidden="true" />
          Scan tickets
        </Link>
      </PageHeading>
      <Reveal delay={0.08} className={adminPanel}>
        <SearchForm
          placeholder="Search guest, email, or reference…"
          initialValue={search}
          onSearch={(value) => {
            setSearch(value);
            setOffset(0);
          }}
        >
          <label className="sr-only" htmlFor="ticket-event-filter">
            Filter event
          </label>
          <select
            className={adminInput}
            id="ticket-event-filter"
            value={eventId}
            onChange={(event) => {
              setEventId(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All events</option>
            {events.data?.map((event) => (
              <option value={event.id} key={event.id}>
                {event.title}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="ticket-status-filter">
            Ticket status
          </label>
          <select
            className={adminInput}
            id="ticket-status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All statuses</option>
            <option value="issued">Issued</option>
            <option value="used">Checked in</option>
            <option value="revoked">Revoked</option>
            <option value="expired">Expired</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </SearchForm>
        <ResourceState
          {...tickets}
          onRetry={tickets.reload}
          empty={!tickets.data?.tickets.length}
          emptyTitle="No tickets found"
          emptyMessage={
            search || eventId || status
              ? "Try another guest, event, or status."
              : "Tickets appear here when a guest’s payment is confirmed."
          }
        >
          <div className={adminTableWrap}>
            <table className={adminTable}>
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Event / ticket</th>
                  <th>Status</th>
                  <th>Reference</th>
                  <th>
                    <span className="sr-only">Open ticket</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tickets.data?.tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td data-label="Guest">
                      <strong>{ticket.attendee_name || "Guest"}</strong>
                      <span>{ticket.attendee_email || "No email"}</span>
                    </td>
                    <td data-label="Event / ticket">
                      <strong>{ticket.event_title}</strong>
                      <span>{ticket.ticket_type}</span>
                    </td>
                    <td data-label="Status">
                      <StatusBadge
                        tone={
                          ticket.status === "used"
                            ? "good"
                            : ticket.status === "revoked"
                              ? "danger"
                              : ticket.status === "issued"
                                ? "good"
                                : "neutral"
                        }
                      >
                        {ticket.status === "used"
                          ? "Checked in"
                          : ticket.status.charAt(0).toUpperCase() +
                            ticket.status.slice(1)}
                      </StatusBadge>
                    </td>
                    <td data-label="Reference">
                      <span
                        className="max-w-45 truncate font-mono"
                        title={ticket.transaction_reference}
                      >
                        {ticket.transaction_reference}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <button
                        type="button"
                        className={adminTextLink}
                        onClick={() => setSelected(ticket.id)}
                      >
                        Open <ArrowUpRight size={15} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ResourceState>
        <Pagination
          offset={offset}
          size={pageSize}
          count={tickets.data?.tickets.length || 0}
          total={tickets.data?.total}
          onChange={setOffset}
          loading={tickets.loading}
        />
      </Reveal>
      {activeId && (
        <TicketDetails
          key={activeId}
          id={activeId}
          onClose={close}
          onUpdated={tickets.reload}
        />
      )}
    </>
  );
}
