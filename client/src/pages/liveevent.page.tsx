import { ArrowUpLeft } from "lucide-react";
import { Link, useParams, useLocation } from "react-router-dom";
import type { EventNavigationState } from "../lib/events";
import { useAuth } from "../hooks/useAuth";
import { useApiResource } from "../hooks/useApiResource";
import type { LiveEvent } from "../lib/api";
import EventBooking from "../components/eventbooking.component";
import EventGallery from "../components/eventgallery.component";
import { cardSurface, scrambleText } from "../lib/ui-styles";
import { usePageTitle } from "../hooks/usePageTitle";
import { isResourceId } from "../lib/resource-id";
import NotFound from "./notfound.page";
import { eventResourceMaxAge } from "../lib/events";
import Reveal from "../components/reveal.component";
import { getLocation, getDateNMonth } from "../lib/date-formatter";
import EventTextDetails from "../components/eventtxtdetails.component";

import gsap from "gsap";
import TextPlugin from "gsap/TextPlugin";
import ScrambleTextPlugin from "gsap/ScrambleTextPlugin";
import { useRef } from "react";
import FeaturedArtists from "../components/featuredartists.component";
import { dummyFeaturedArtists } from "../lib/events";
import BrandsWorkedWith from "../components/brandsworkedwith.component";
import HomeEvents from "../components/events.component";

gsap.registerPlugin(TextPlugin, ScrambleTextPlugin);

export default function LiveEventPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const navigationState =
    location.state as Partial<EventNavigationState> | null;

  const navigationEvent = navigationState?.event;
  const navigationUpdatedAt = navigationState?.updatedAt;

  const updatedAtMs =
    typeof navigationUpdatedAt === "number"
      ? navigationUpdatedAt < 1_000_000_000_000
        ? navigationUpdatedAt * 1000
        : navigationUpdatedAt : NaN;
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

  const resourceUrl =
    isResourceId(id) && !cachedEvent
      ? `/events/${encodeURIComponent(String(id))}`
      : null;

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

  const textRef = useRef<HTMLSpanElement>(null);
  const hasEnded = (dateString: string) => {
    const date = new Date(dateString);
    const now = Date.now();
    return now > date.getTime();
  };

  const handleMouseEnter = () => {
    if (!textRef.current) return;
    gsap.to(textRef.current, {
      duration: 0.8,
      scrambleText: {
        text: "BACK TO EVENTS",
        chars: scrambleText,
        speed: 0.5,
      },
      overwrite: true,
    });
  };

  if (!isResourceId(id) || errorStatus === 404)
    return (
      <NotFound
        title="We couldn’t find this event."
        message="This event link is unavailable. Explore the latest Sunsowt events to find your next night out."
      />
    );

  return (
    <section className="bg-black section-space">
      <Link
        to="/events"
        className="mt-20 md:mt-30 lg:mt-20 xl:mt-auto mb-8 inline-flex min-h-11 items-center gap-2 font-display text-sm text-subtle"
      >
        <div className="flex items-center justify-center bg-white text-black hover:bg-primary hover:text-white duration-300 text-sm gap-5 w-[180px] py-2 ml-10">
          <ArrowUpLeft size={17} aria-hidden="true" />
          <span ref={textRef} onMouseEnter={handleMouseEnter}>
            {" "}
            BACK TO EVENTS
          </span>
        </div>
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
            <p className="text-[13px] text-center mt-5 mb-8 monserat-heavy">
              {hasEnded(event.start_date) ? "PAST EVENT" : "UPCOMING EVENT"}
            </p>
            <div className="flex flex-col md:px-10 lg:px-auto gap-10 md:gap-auto md:flex-row justify-evenly items-center monserat py-10">
              <div>
                <div>
                  <h3 className="text-[50px] md:text-[80px] monserat-heavy">
                    {event.title}
                  </h3>
                  <div className="flex gap-5">
                    {[
                      getDateNMonth(event.start_date),
                      getLocation(event.location),
                    ].map((item, key) => (
                      <div
                        className="flex items-center justify-center text-black bg-white text-sm w-[62px] px-1 "
                        key={key}
                      >
                        <p>{item}</p>
                      </div>
                    ))}
                  </div>
                  <div className="text-[14px] w-[350px] md:w-[450px] py-4">
                    <p>{event.description}</p>
                  </div>
                  <EventTextDetails
                    dateString={event.start_date}
                    venue={event.location}
                  />
                </div>
              </div>
              <div className="h-[400px] px-5 md:px-auto md:h-[500px] overflow-hidden">
                <img
                  src={event.image_path}
                  width={400}
                  loading="eager"
                  alt="event-banner"
                />
              </div>
            </div>
          </Reveal>

          <div
            className="
              mt-16 sm:mt-20 lg:mt-24
              items-start
              gap-10
              px-6 sm:px-20 lg:px-30 xl:px-40 pb-15
              flex flex-col-reverse md:flex-row items-center justify-center
            "
          >
            {/* FEATURED ARTISTS */}
            <section className="w-full min-w-0 self-start">
              <div className="mb-6">
                <h2 className="monserat-heavy text-xl sm:text-2xl">
                  FEATURING
                </h2>

                <p className="mt-2 text-xs text-white/40">
                  The artists bringing the experience to life.
                </p>
              </div>

              <FeaturedArtists artists={dummyFeaturedArtists} />
            </section>

            {/* TICKET BOOKING */}
            <aside
              className="
                w-full min-w-0 self-start
                lg:max-w-[520px]
                lg:justify-self-end
              "
            >
              <EventBooking
                key={`${event.id}:${user?.id || "guest"}`}
                event={event}
              />
            </aside>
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
          <BrandsWorkedWith />
          <HomeEvents />
        </>
      )}
    </section>
  );
}
