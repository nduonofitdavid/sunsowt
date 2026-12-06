import { ArrowLeft, ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import EventGallery from "../components/eventgallery.component";
import { useApiResource } from "../hooks/useApiResource";
import { usePageTitle } from "../hooks/usePageTitle";
import { formatDate } from "../lib/api";
import type { LiveEvent } from "../lib/api";
import { isResourceId } from "../lib/resource-id";
import { cardSurface } from "../lib/ui-styles";
import NotFound from "./notfound.page";
import { eventResourceMaxAge } from "../lib/events";
import Reveal from "../components/reveal.component";

export default function EventPhotosPage() {
  const { id } = useParams();
  const { data: event, loading, error, errorStatus, reload } = useApiResource<LiveEvent>(isResourceId(id) ? `/events/${encodeURIComponent(id || "")}` : null, { maxAge: eventResourceMaxAge });
  usePageTitle(event ? `${event.title} · Photos` : undefined);
  if (!isResourceId(id) || errorStatus === 404) return <NotFound title="This photo library couldn’t be found." message="This event may no longer be available. Browse the published Sunsowt photo collections instead." backTo="/events#photo-library" backLabel="Photo library" />;
  return (
    <section className="page-shell section-space">
      <Link to="/events#photo-library" className="mb-8 inline-flex min-h-11 items-center gap-2 font-display text-xs text-subtle"><ArrowLeft size={16} aria-hidden="true" /> Photo library</Link>
      {loading && <p role="status" className="py-8 text-sm text-subtle">Opening the event photos…</p>}
      {error && <div className={`${cardSurface} rounded-2xl p-6`}><h1 className="text-xl">We couldn’t load these photos.</h1><p role="alert" className="mt-3 text-sm text-subtle">{error}</p><button type="button" onClick={reload} className="button-secondary mt-5 text-xs">Try again</button></div>}
      {event && <>
        <Reveal immediate className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <p className="mb-3 font-display text-xs text-subtle">{event.event_type}</p>
            <h1 className="display-heading max-w-3xl">{event.title}</h1>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs leading-6 text-subtle"><span className="inline-flex items-center gap-2"><CalendarDays size={15} aria-hidden="true" />{formatDate(event.start_date)}</span><span className="inline-flex items-center gap-2"><MapPin size={15} aria-hidden="true" />{event.location}</span></div>
          </div>
          <Link to={`/events/${event.id}`} className="button-secondary shrink-0 self-start text-xs">Event details <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </Reveal>
        {event.gallery_images?.length ? <EventGallery photos={event.gallery_images.map((src, index) => ({ src, alt: `${event.title} · photo ${index + 1}` }))} title="Event photos" description="Photos selected and shared by Sunsowt for this event." /> : <p className={`${cardSurface} rounded-2xl p-6 text-sm text-subtle`}>No photos have been published for this event yet.</p>}
      </>}
    </section>
  );
}
