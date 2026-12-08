import { useId, useState } from "react";
import { ArrowUpRight, Images } from "lucide-react";
import { Link } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import { useNearViewport } from "../hooks/useNearViewport";
import type { LiveEvent } from "../lib/api";
import { eventResourceMaxAge, toPhotoLibraryCard } from "../lib/events";
import { cardSurface } from "../lib/ui-styles";
import EventCollection from "./eventcollection.component";
import EventPagination from "./eventpagination.component";
import PhotoLibraryFilters from "./photolibraryfilters.component";
import Reveal from "./reveal.component";

export default function PhotoLibrary({ compact = false }: { compact?: boolean }) {
  const id = useId();
  const { ref, near } = useNearViewport();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = compact ? 4 : 12;
  const params = new URLSearchParams({ limit: String(compact ? pageSize : pageSize + 1), offset: String(page * pageSize) });
  if (search) params.set("title", search);
  if (category) params.set("event_type", category);
  const { data, loading, error, reload, updatedAt, scope, revision } = useApiResource<LiveEvent[]>(near ? `/events/library?${params}` : null, { maxAge: eventResourceMaxAge });
  const categories = useApiResource<string[]>(near && !compact ? "/events/library/categories" : null, { maxAge: eventResourceMaxAge });
  const events = (data || []).slice(0, pageSize).map(toPhotoLibraryCard);
  const filtered = Boolean(search || category);
  const clearFilters = () => { setQuery(""); setSearch(""); setCategory(""); setPage(0); };

  return (
    <section ref={ref} id={compact ? "home-photo-library" : "photo-library"} className="bg-canvas" aria-labelledby={id} aria-busy={!near || loading}>
      <div className="page-shell py-10 sm:py-12">
        <Reveal className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 id={id} className="section-heading">{compact ? "From our nights" : "Photo library"}</h2>
            <p className="muted mt-2 max-w-lg text-[13px]">From the decks to the dance floor. Find the photos from your night.</p>
          </div>
          {compact && <Link to="/events#photo-library" className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start font-display text-xs text-deep-primary hover:underline hover:underline-offset-4">All event photos <ArrowUpRight size={16} aria-hidden="true" /></Link>}
        </Reveal>
        {!compact && <PhotoLibraryFilters categories={categories.data || []} category={category} query={query} onQueryChange={setQuery} filtered={filtered} onSearch={(value) => { setSearch(value); setPage(0); }} onCategoryChange={(value) => { setCategory(value); setPage(0); }} onReset={clearFilters} />}
        {!compact && categories.error && <p role="alert" className="mb-5 text-xs leading-6 text-subtle">Photo categories couldn’t load. <button type="button" onClick={categories.reload} className="min-h-11 font-display underline underline-offset-4">Retry categories</button></p>}
        {!near || loading ? (
          <p role="status" className="py-8 text-sm text-subtle">Loading event photos…</p>
        ) : error ? (
          <div className={`${cardSurface} rounded-2xl p-6`}><h3 className="text-lg">Photos couldn’t be loaded.</h3><p role="alert" className="mt-3 text-xs leading-6 text-subtle">{error}</p><button type="button" onClick={reload} className="button-secondary mt-5 text-xs">Try again</button></div>
        ) : events.length ? (
          <EventCollection events={events} label="Published event photo libraries" updatedAt={updatedAt} scope={scope} revision={revision} />
        ) : (
          <div className={`${cardSurface} rounded-2xl p-6 sm:p-8`}>
            <Images size={24} className="mb-4 text-subtle" aria-hidden="true" />
            <h3 className="text-lg">{filtered ? "No matching photo collections." : page > 0 ? "You’ve reached the end." : "Photos are on their way."}</h3>
            <p className="mt-3 max-w-lg text-xs leading-6 text-subtle">{filtered ? "Try another event name or category." : page > 0 ? "Return to the previous page to keep browsing." : "Event photos will appear here when they’re published. Explore upcoming events in the meantime."}</p>
            {filtered ? <button type="button" onClick={clearFilters} className="button-secondary mt-5 text-xs">Clear filters</button> : page === 0 && <Link to="/events#upcoming-events" className="button-secondary mt-5 text-xs">Explore events <ArrowUpRight size={15} aria-hidden="true" /></Link>}
          </div>
        )}
        {!compact && <EventPagination label="Photo library pages" page={page} hasNext={(data?.length || 0) > pageSize} loading={loading} onPageChange={setPage} />}
      </div>
    </section>
  );
}
