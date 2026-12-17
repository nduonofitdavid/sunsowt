import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { TicketOrderSummary } from "../lib/order-types";
import { interactiveCardSurface } from "../lib/ui-styles";

export default function AccountTicketCard({order}: { order: TicketOrderSummary}) {
  const quantity = `${order.ticket_count} ${order.ticket_count === 1 ? "ticket" : "tickets"}`;

  return (
    <Link
      to={`/account/orders/${order.id}`}
      className={`${interactiveCardSurface} group flex h-[230px] w-full min-w-0 overflow-hidden rounded-2xl sm:h-[250px]`}
    >
      {/* EVENT IMAGE */}
      <div className="relative h-full w-[42%] shrink-0 overflow-hidden">
        <img
          src={order.event_image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
        />

        <span
          className="absolute left-2.5 top-2.5 rounded-full border border-black/10 bg-white px-2.5 py-1 font-display text-[10px] font-medium text-ink shadow-sm"
        >
          {quantity}
        </span>
      </div>

      {/* TICKET DETAILS */}
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <p className="font-display text-[10px] font-medium text-deep-primary sm:text-[11px]">
          {order.ticket_type} ·{" "}
          {order.is_buyer ? "Your purchase" : "Shared with you"}
        </p>

        <h3 className="mt-1.5 line-clamp-2 text-sm leading-snug tracking-tight sm:text-base">
          {order.event_title}
        </h3>

        <p className="mt-3 text-[10px] leading-4 text-subtle">
          {order.available_count} ready to use
          {order.used_count > 0 ? ` · ${order.used_count} checked in` : ""}
        </p>

        <span
          className="mt-auto inline-flex items-center gap-2 pt-3 font-display text-[11px] font-semibold text-foreground sm:text-xs"
        >
          {order.is_buyer ? "Manage tickets" : "View tickets"}
          <ArrowUpRight size={15} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
