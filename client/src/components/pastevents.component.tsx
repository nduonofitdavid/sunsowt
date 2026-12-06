import { useId, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import type { LiveEvent } from "../lib/api";
import { eventResourceMaxAge, toPastEventCard } from "../lib/events";
import EventCollection from "./eventcollection.component";
import Reveal from "./reveal.component";

export default function PastEvents({ compact = false }: { compact?: boolean }) {
  const headingId = useId();
  const [page, setPage] = useState(0);
  const pageSize = compact ? 4 : 12;
  const offset = compact ? 0 : page * pageSize;
  const { data, loading, error, reload, updatedAt, scope, revision } = useApiResource<LiveEvent[]>(`/events/past?limit=${compact ? pageSize : pageSize + 1}&offset=${offset}`, { maxAge: eventResourceMaxAge });
  if (!loading && !error && !data?.length && page === 0) return null;

  const events = (data || []).slice(0, pageSize).map(toPastEventCard);

  return (
    <section id="past-events" className="bg-canvas" aria-labelledby={headingId} aria-busy={loading}>
      <div className="page-shell py-10 sm:py-12">
        <Reveal className="mb-8 flex items-end justify-between gap-5">
          <div>
            <h2 id={headingId} className="section-heading">Past events</h2>
            <p className="muted mt-2 max-w-lg text-[13px]">The music, the people, and the nights we’ve shared.</p>
          </div>
          {compact && (
            <Link to="/events#past-events" className="inline-flex min-h-11 shrink-0 items-center gap-2 font-display text-xs text-deep-primary hover:underline hover:underline-offset-4">View all <ArrowUpRight size={16} aria-hidden="true" /></Link>
          )}
        </Reveal>
        {loading ? (
          <p className="py-6 text-sm text-subtle" role="status">Loading past events…</p>
        ) : error ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-subtle" role="alert">
            <p>Past events could not be loaded.</p>
            <button type="button" onClick={reload} className="min-h-11 underline underline-offset-4 hover:text-foreground">Try again</button>
          </div>
        ) : !events.length ? (
          <p className="text-sm text-subtle">There are no more past events on this page. Return to the previous page to keep browsing.</p>
        ) : (
          <EventCollection events={events} label="Past Sunsowt events" updatedAt={updatedAt} scope={scope} revision={revision} />
        )}
        {!compact && (page > 0 || (data?.length || 0) > pageSize) && (
          <nav className="mt-7 flex flex-wrap items-center justify-between gap-3" aria-label="Past events pages">
            <button type="button" disabled={loading || page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="button-secondary gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"><ArrowLeft size={15} aria-hidden="true" /> Previous</button>
            <span className="text-xs text-subtle" aria-live="polite">Page {page + 1}</span>
            <button type="button" disabled={loading || (data?.length || 0) <= pageSize} onClick={() => setPage((value) => value + 1)} className="button-secondary gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">Next <ArrowRight size={15} aria-hidden="true" /></button>
          </nav>
        )}
      </div>
    </section>
  );
}
