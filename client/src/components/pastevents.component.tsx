import { useId, useState } from "react";
import { useApiResource } from "../hooks/useApiResource";
import type { LiveEvent } from "../lib/api";
import { eventResourceMaxAge, toPastEventCard } from "../lib/events";
import EventCollection from "./eventcollection.component";
import EventPagination from "./eventpagination.component";
import Reveal from "./reveal.component";

const PastEvents = ({ compact = false }: { compact?: boolean }) => {
  const headingId = useId();
  const [page, setPage] = useState(0);
  const pageSize = compact ? 4 : 12;
  const offset = compact ? 0 : page * pageSize;
  const { data, loading, error, reload, updatedAt, scope, revision } = useApiResource<LiveEvent[]>(`/events/past?limit=${compact ? pageSize : pageSize + 1}&offset=${offset}`, { maxAge: eventResourceMaxAge });
  if (!loading && !error && !data?.length && page === 0) return null;

  const events = (data || []).slice(0, pageSize).map(toPastEventCard);

  return (
    <section id="past-events" className="bg-black" aria-labelledby={headingId} aria-busy={loading}>
      <div className="page-shell py-10 sm:py-12">
        <Reveal>
            <h2 id={headingId} className="text-[15px] text-center monserat-heavy">PAST EVENTS</h2>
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
        {!compact && <EventPagination label="Past events pages" page={page} hasNext={(data?.length || 0) > pageSize} loading={loading} onPageChange={setPage} />}
      </div>
    </section>
  );
}

export default PastEvents;
