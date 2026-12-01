import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { previousEvents } from "../lib/events";
import EventCollection from "./eventcollection.component";

const HomeEvents = () => (
  <section
    className="page-shell section-space border-b border-foreground/10"
    aria-labelledby="previous-events-title"
  >
    <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <p className="eyebrow mb-3">From the archive</p>
        <h2 id="previous-events-title" className="section-heading">
          Previous events.
        </h2>
        <p className="muted mt-3 max-w-lg text-[13px]">
          A look back at the music, the crowds, and the nights we’ve brought
          together. Your next event starts with Sunsowt.
        </p>
      </div>
      <Link
        to="/events"
        className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start font-display text-[13px] hover:text-deep-primary sm:self-auto"
      >
        All events <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </div>
    <EventCollection events={previousEvents} label="Previous Sunsowt events" />
    <p className="mt-7 font-display text-xs text-foreground/55">
      Highlights from previous events. Tickets for archived events are closed.
    </p>
  </section>
);
export default HomeEvents;
