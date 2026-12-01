import { useState } from "react";
import { ArrowDownRight, Search, X } from "lucide-react";
import EventCollection from "../components/eventcollection.component";
import UpcomingEvents from "../components/upcomingevents.component";
import { previousEvents } from "../lib/events";

const categories = ["All events", "DJ nights", "Venue parties"] as const;
type Category = (typeof categories)[number];

const Events = () => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("All events");
  const search = query.trim().toLocaleLowerCase();
  const filtered = previousEvents.filter(
    (event) =>
      (category === "All events" || event.category === category) &&
      `${event.title} ${event.description} ${event.category}`
        .toLocaleLowerCase()
        .includes(search),
  );
  const hasFilters = search !== "" || category !== "All events";
  const clearFilters = () => {
    setQuery("");
    setCategory("All events");
  };
  return (
    <>
      <section className="page-shell section-space">
        <p className="eyebrow mb-5">Events & tickets</p>
        <div className="grid gap-8 lg:grid-cols-[1fr_300px] lg:items-end lg:gap-16">
          <h1 className="display-heading">
            Find your next
            <br />
            <span className="text-deep-primary">night out.</span>
          </h1>
          <div>
            <p className="muted max-w-md text-[13px]">
              Explore events created and hosted by Sunsowt. Find your next night
              out and get your ticket when new dates go live.
            </p>
            <a
              href="#upcoming-events"
              className="mt-5 inline-flex min-h-11 items-center gap-3 font-display text-[13px]"
            >
              See what’s coming up{" "}
              <ArrowDownRight size={19} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
      <UpcomingEvents />
      <section
        id="previous-events"
        className="page-shell border-t border-foreground/10 pt-12 pb-20 sm:pb-24"
        aria-labelledby="previous-events-heading"
      >
        <p className="eyebrow mb-3">From the archive</p>
        <h2 id="previous-events-heading" className="section-heading">
          Previous events.
        </h2>
        <p className="muted mt-3 max-w-lg text-[13px]">
          The music, the crowds, and a few moments worth remembering. Ticket
          sales for these archived events are closed.
        </p>
        <div className="mt-9 mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter previous events by category"
          >
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={`min-h-11 rounded-full border px-5 py-3 font-display text-sm transition-colors ${category === item ? "border-ink bg-ink text-white" : "border-foreground/15 text-foreground/65 hover:border-foreground/50"}`}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-[310px]">
            <Search
              size={18}
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-foreground/50"
              aria-hidden="true"
            />
            <label htmlFor="event-search" className="sr-only">
              Search previous events
            </label>
            <input
              id="event-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a previous event"
              className="field-input rounded-full pl-11 pr-12"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-foreground/60"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div className="mb-6 flex min-h-11 items-center justify-between gap-4">
          <p
            className="font-display text-xs text-foreground/55"
            aria-live="polite"
            aria-atomic="true"
          >
            {filtered.length} {filtered.length === 1 ? "event" : "events"}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex min-h-11 items-center gap-2 font-display text-sm underline underline-offset-4"
            >
              Clear filters <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        {filtered.length ? (
          <EventCollection
            events={filtered}
            label="Previous events matching your filters"
          />
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl bg-surface/50 px-6 py-14 text-center">
            <Search
              size={28}
              className="mb-5 text-deep-primary"
              aria-hidden="true"
            />
            <h3 className="font-display text-2xl tracking-tight">
              No events found.
            </h3>
            <p className="muted mt-3 mb-7 max-w-sm text-sm">
              Try a different search or browse all previous events.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="button-primary"
            >
              View all previous events
            </button>
          </div>
        )}
      </section>
    </>
  );
};
export default Events;
