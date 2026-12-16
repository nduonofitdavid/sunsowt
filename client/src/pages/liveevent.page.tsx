import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import { Link, useParams, useLocation } from "react-router-dom";
import type { EventNavigationState } from "../lib/events";
import { useAuth } from "../hooks/useAuth";
import { useApiResource } from "../hooks/useApiResource";
import { formatDate } from "../lib/api";
import type { LiveEvent } from "../lib/api";
import EventBooking from "../components/eventbooking.component";
import EventGallery from "../components/eventgallery.component";
import { cardSurface } from "../lib/ui-styles";
import { usePageTitle } from "../hooks/usePageTitle";
import { isResourceId } from "../lib/resource-id";
import NotFound from "./notfound.page";
import { eventResourceMaxAge } from "../lib/events";
import Reveal from "../components/reveal.component";

export default function LiveEventPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const navigationState =
    location.state as Partial<EventNavigationState> | null;

  const navigationEvent = navigationState?.event;
  const navigationUpdatedAt = navigationState?.updatedAt;

  const updatedAtMs = typeof navigationUpdatedAt === "number" ? navigationUpdatedAt < 1_000_000_000_000 ? navigationUpdatedAt * 1000 : navigationUpdatedAt : NaN;
  const cacheAge = Date.now() - updatedAtMs;

  const hasFreshNavigationCache = Boolean(
    navigationEvent &&
    navigationEvent.id === id &&
    Number.isFinite(updatedAtMs) &&
    cacheAge >= 0 &&
    cacheAge <= eventResourceMaxAge &&
    typeof navigationState?.scope === "number" &&
    typeof navigationState?.revision === "number",
  );

  const cachedEvent = hasFreshNavigationCache ? navigationEvent! : null;

  const resourceUrl = isResourceId(id) && !cachedEvent ? `/events/${encodeURIComponent(String(id))}` : null;

  const {
    data: fetchedEvent,
    loading: requestLoading,
    error: requestError,
    errorStatus,
    reload,
  } = useApiResource<LiveEvent>(resourceUrl, { maxAge: eventResourceMaxAge });

  // Prefer the event supplied by the listing page.
  const event = cachedEvent ?? fetchedEvent;

  const loading = !event && requestLoading;
  const error = !event ? requestError : null;

  usePageTitle(event?.title);

  if (!isResourceId(id) || errorStatus === 404)
    return (
      <NotFound
        title="We couldn’t find this event."
        message="This event link is unavailable. Explore the latest Sunsowt events to find your next night out."
      />
    );

  return (
    <section className="page-shell section-space">
      <Link
        to="/events"
        className="mb-8 inline-flex min-h-11 items-center gap-2 font-display text-sm text-subtle"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        All events
      </Link>
      {loading && (
        <p role="status" className="muted py-10 text-sm">
          Opening this event…
        </p>
      )}
      {error && (
        <div className={`${cardSurface} rounded-2xl p-6`}>
          <h1 className="text-xl">We couldn’t open this event.</h1>
          <p role="alert" className="muted mt-3 text-sm">
            {error}
          </p>
          <button
            type="button"
            onClick={reload}
            className="button-primary mt-5"
          >
            Try again
          </button>
        </div>
      )}
      {event && (
        <>
          <Reveal immediate>
            <p className="eyebrow mb-4">{event.event_type}</p>
            <h1 className="display-heading max-w-3xl">{event.title}</h1>
          </Reveal>
          <div className="mt-9 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            <div className="min-w-0">
              <Reveal delay={0.08}>
                <img
                  src={event.image_path}
                  alt=""
                  className="max-h-[560px] w-full rounded-3xl object-cover"
                />
              </Reveal>
              <Reveal className="mt-7 space-y-4">
                <p className="flex items-start gap-3 text-sm leading-6">
                  <CalendarDays
                    size={20}
                    className="shrink-0 text-deep-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {formatDate(event.start_date)}
                    <span className="muted block text-xs">
                      Until {formatDate(event.end_date)}
                    </span>
                  </span>
                </p>
                <p className="flex items-start gap-3 text-sm leading-6">
                  <MapPin
                    size={20}
                    className="shrink-0 text-deep-primary"
                    aria-hidden="true"
                  />
                  {event.location}
                </p>
                <p className="muted whitespace-pre-line pt-3 text-sm">
                  {event.description}
                </p>
              </Reveal>
            </div>
            <EventBooking
              key={`${event.id}:${user?.id || "guest"}`}
              event={event}
            />
          </div>
          {event.gallery_images?.length > 0 && (
            <div className="mt-12 sm:mt-16">
              <EventGallery
                photos={event.gallery_images.map((src, index) => ({
                  src,
                  alt: `${event.title} · gallery photo ${index + 1}`,
                }))}
                title="Event photos"
                description="A look at previous nights, the setting, and the atmosphere, selected by Sunsowt."
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
