import { useState } from "react";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import OrderTicketRow from "../components/orderticketrow.component";
import Reveal from "../components/reveal.component";
import ResourceRefresh from "../components/resourcerefresh.component";
import { useApiResource } from "../hooks/useApiResource";
import { useAuth } from "../hooks/useAuth";
import { usePageTitle } from "../hooks/usePageTitle";
import { formatDate, formatMoney, type AccountTicket } from "../lib/api";
import type { TicketOrder } from "../lib/order-types";
import { isResourceId } from "../lib/resource-id";
import { getResourceRevision, getResourceScope } from "../lib/resource-cache";
import { cardSurface } from "../lib/ui-styles";
import NotFound from "./notfound.page";

function OrderDetails({ id }: { id: string }) {
  const { user } = useAuth();
  const { data: order, loading, error, errorStatus, reload, updatedAt, scope, revision } = useApiResource<TicketOrder>(`/users/my-orders/${encodeURIComponent(id)}`, { maxAge: 15_000 });
  const [updates, setUpdates] = useState<Record<string, { ticket: AccountTicket; updatedAt: number; scope: number; revision: number }>>({});
  usePageTitle(order ? `${order.event_title} · Your tickets` : undefined);

  const onSaved = (ticket: AccountTicket) => {
    if (scope !== getResourceScope()) return;
    const update = { ticket, updatedAt: Date.now(), scope, revision: getResourceRevision() };
    setUpdates((current) => ({ ...current, [ticket.ticket_id]: update }));
  };

  const tickets = order?.tickets.map((ticket) => {
    const update = updates[ticket.ticket_id];
    const newer = update && (update.revision > revision || (update.revision === revision && update.updatedAt > updatedAt));
    return update?.scope === scope && newer ? update : { ticket, updatedAt, scope, revision };
  }) || [];

  const assignedCount = tickets.filter(({ ticket }) => ticket.attendee_email && ticket.attendee_email.toLowerCase() !== user?.email.toLowerCase()).length;
  if (errorStatus === 404) return <NotFound title="We couldn’t find this purchase." message="This purchase isn’t available in your account. Open My tickets to find your purchases and tickets shared with you." backTo="/account" backLabel="My tickets" />;
  return (
    <section className="page-shell pt-30 section-space">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <Link to="/account" className="inline-flex min-h-11 items-center gap-2 text-sm text-subtle"><ArrowLeft size={17} aria-hidden="true" />My tickets</Link>
        <ResourceRefresh loading={loading} onRefresh={reload} label="Refresh this purchase and its tickets" />
      </div>
      {loading && <p role="status" className="py-10 text-sm text-subtle">Opening your tickets…</p>}
      {error && <div className={`${cardSurface} rounded-2xl p-6`}><h1 className="text-xl">We couldn’t open this purchase.</h1><p role="alert" className="mt-3 text-sm text-subtle">{error}</p><button type="button" onClick={reload} className="button-primary mt-5">Try again</button></div>}
      {order && <div className="mx-auto max-w-5xl">
        <Reveal immediate className={`${cardSurface} overflow-hidden rounded-3xl sm:grid sm:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]`}>
          <img src={order.event_image} alt="" className="aspect-[16/9] h-full w-full object-cover sm:aspect-auto" />
          <div className="p-5 sm:p-7">
            <p className="text-xs text-deep-primary">{order.is_buyer ? "Your purchase" : "Shared with you"} · {order.ticket_type}</p>
            <h1 className="mt-3 font-display text-2xl leading-tight tracking-tight sm:text-3xl">{order.event_title}</h1>
            <div className="mt-4 space-y-2 text-xs leading-6 text-subtle">
              <p className="flex gap-2"><CalendarDays size={16} className="mt-1 shrink-0" aria-hidden="true" />{formatDate(order.start_date)}</p>
              <p className="flex gap-2"><MapPin size={16} className="mt-1 shrink-0" aria-hidden="true" />{order.location}</p>
            </div>
            <dl className="mt-5 flex flex-wrap gap-x-7 gap-y-3 text-xs">
              <div><dt className="text-subtle">Tickets</dt><dd className="mt-1 font-display text-lg">{order.ticket_count}</dd></div>
              <div><dt className="text-subtle">Ready to use</dt><dd className="mt-1 font-display text-lg">{order.available_count}</dd></div>
              <div><dt className="text-subtle">Checked in</dt><dd className="mt-1 font-display text-lg">{order.used_count}</dd></div>
              {order.is_buyer && <div><dt className="text-subtle">Assigned to guests</dt><dd className="mt-1 font-display text-lg">{assignedCount}</dd></div>}
              {order.total_price !== null && <div><dt className="text-subtle">Total paid</dt><dd className="mt-1 font-display text-lg">{formatMoney(order.total_price)}</dd></div>}
            </dl>
          </div>
        </Reveal>
        <Reveal className="mb-5 mt-9 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-xl">{order.is_buyer ? "Manage your tickets" : "Your tickets"}</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-subtle">{order.is_buyer ? "Each pass has its own QR code, so guests can arrive separately. Open a ticket to send it to a guest or view its code. You can add guest emails whenever you’re ready." : "These are the tickets you’ve accepted. Each QR code admits one person and can be checked in once."}</p></div>
        </Reveal>
        <div className="space-y-3">{tickets.map(({ ticket, updatedAt, scope, revision }, index) => <OrderTicketRow key={ticket.ticket_id} ticket={ticket} updatedAt={updatedAt} scope={scope} revision={revision} orderId={order.id} buyerEmail={user?.email || ""} isBuyer={order.is_buyer} index={index} onSaved={onSaved} />)}</div>
        {order.transaction_reference && <p className="mt-6 break-all text-[10px] leading-6 text-subtle">Payment reference: {order.transaction_reference}</p>}
      </div>}
    </section>
  );
}

export default function OrderPage() {
  const { id } = useParams();
  if (!isResourceId(id)) return <NotFound title="We couldn’t find this purchase." message="Check the link or open your account to see your purchases." backTo="/account" backLabel="My tickets" />;
  return <OrderDetails key={id} id={id || ""} />;
}
