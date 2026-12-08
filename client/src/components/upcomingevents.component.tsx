import { useState } from "react";
import { ArrowUpRight, CalendarDays, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import { formatDate, formatMoney } from "../lib/api";
import type { LiveEvent } from "../lib/api";
import { cardSurface, interactiveCardSurface } from "../lib/ui-styles";
import { eventResourceMaxAge } from "../lib/events";
import { rememberResource } from "../lib/resource-cache";
import Reveal from "./reveal.component";
import EventPagination from "./eventpagination.component";

const pageSize = 12;

export default function UpcomingEvents() {
  const [page, setPage] = useState(0);
  const { data, loading, error, reload, updatedAt, scope, revision } = useApiResource<LiveEvent[]>(`/events/?limit=${pageSize + 1}&offset=${page * pageSize}`, { maxAge: eventResourceMaxAge });
  const events = data?.slice(0, pageSize);
  return (
    <section
      id="upcoming-events"
      className="page-shell pb-10 sm:pb-12"
      aria-labelledby="upcoming-events-heading"
    >
      <Reveal className="mb-6"><h2 id="upcoming-events-heading" className="section-heading">Upcoming events</h2></Reveal>
      {loading && (
        <p className="muted py-8 text-sm" role="status">
          Finding your next night out…
        </p>
      )}
      {error && (
        <div className={`${cardSurface} rounded-2xl p-6`}>
          <h3 className="text-lg">
            Upcoming events are temporarily unavailable.
          </h3>
          <p role="alert" className="muted mt-2 text-xs">
            {error}
          </p>
          <button
            type="button"
            onClick={reload}
            className="button-secondary mt-5 text-xs"
          >
            Try again
          </button>
        </div>
      )}
      {!loading && !error && events?.length === 0 && (
        <div
          className={`${cardSurface} flex flex-col items-start gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:gap-5 sm:p-8`}
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-muted text-foreground">
            <Ticket size={22} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg">{page > 0 ? "You’ve reached the end." : "No upcoming events listed yet."}</h3>
            <p className="muted mt-2 max-w-2xl text-[13px]">
              {page > 0 ? "Return to the previous page to keep browsing." : "New dates and ticket availability will appear here. In the meantime, explore highlights from our previous events below."}
            </p>
          </div>
        </div>
      )}
      {!loading && !error && events && events.length > 0 && (
        <ul className="event-collection" aria-label="Upcoming events">
          {events.map((event, index) => (
            <Reveal as="li" key={event.id} delay={Math.min(index, 3) * 0.05} className="min-w-0 snap-start">
              <Link
                to={`/events/live/${event.id}`}
                onClick={() => rememberResource(`/events/${event.id}`, event, updatedAt, scope, revision)}
                className={`${interactiveCardSurface} group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl`}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-ink">
                  <img
                    src={event.image_path}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-black/70 px-2.5 py-1 font-display text-[10px] text-white">
                    {event.event_type}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <p className="mb-2 flex items-start gap-1.5 font-display text-[10px] leading-4 text-deep-primary">
                    <CalendarDays
                      size={13}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    {formatDate(event.start_date)}
                  </p>
                  <h3 className="line-clamp-2 text-[15px] leading-snug sm:text-[17px]">
                    {event.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-[1.6] text-subtle sm:text-xs">
                    {event.location}
                  </p>
                  <span className="mt-auto flex items-center justify-between gap-2 pt-3 font-display text-[11px] text-deep-primary sm:pt-4 sm:text-xs">
                    <span>
                      From{" "}
                      {formatMoney(
                        Math.min(...event.prices.map((price) => price.price)),
                      )}
                    </span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </ul>
      )}
      <EventPagination label="Upcoming events pages" page={page} hasNext={(data?.length || 0) > pageSize} loading={loading} onPageChange={setPage} />
    </section>
  );
}
