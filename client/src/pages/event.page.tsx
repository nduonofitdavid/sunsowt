import { ArrowLeft, ArrowUpRight, AudioLines, Camera, Ticket, } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { assets } from "../assets/assets";
import { previousEvents } from "../lib/events";
import EventCollection from "../components/eventcollection.component";
import NotFound from "./notfound.page";

const Event = () => {
  const { id } = useParams();
  const event = previousEvents.find((item) => item.id === id);
  if (!event) return <NotFound title="This event isn’t in the archive." message="We couldn’t find this event. Explore upcoming dates and previous Sunsowt nights instead." />;
  const related = previousEvents.filter((item) => item.id !== id);
  return (
    <>
      <section className="page-shell pt-9 pb-14 md:pt-12 md:pb-20">
        <Link
          to="/events"
          className="mb-9 inline-flex min-h-11 items-center gap-2 font-display text-sm text-foreground/60 hover:text-deep-primary"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          All events
        </Link>
        <div className="grid gap-8 lg:grid-cols-[1.3fr_.7fr] lg:items-end">
          <div>
            <p className="eyebrow mb-5">
              {event.category} · {event.label}
            </p>
            <h1 className="display-heading">{event.title}</h1>
          </div>
          <p className="muted max-w-md text-sm">{event.description}</p>
        </div>
        <div className="mt-10 grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
          <div className="relative overflow-hidden rounded-3xl bg-ink">
            <img
              src={event.imagePath}
              alt={`Highlights from ${event.title}`}
              width={853}
              height={1280}
              className="h-[440px] w-full object-cover object-[center_35%] sm:h-[560px]"
            />
            <span className="absolute bottom-5 left-5 rounded-full border border-white/20 bg-black/25 px-4 py-2 font-display text-xs text-white backdrop-blur-md">
              From the Sunsowt photo library
            </span>
          </div>
          <aside
            className="flex flex-col justify-between rounded-3xl bg-surface/60 p-6 sm:p-9"
            aria-labelledby="ticket-status-title"
          >
            <div>
              <Ticket
                size={30}
                strokeWidth={1.5}
                className="mb-8 text-deep-primary"
                aria-hidden="true"
              />
              <p className="eyebrow mb-4">Ticket information</p>
              <h2 id="ticket-status-title" className="text-2xl tracking-tight">
                From the archive.
              </h2>
              <p className="muted mt-5 text-sm">
                A look back at previous Sunsowt events. Tickets for archived
                events are closed. Visit the events page for upcoming dates and
                ticket availability.
              </p>
            </div>
            <div className="mt-10 pt-2">
              <p className="mb-5 flex items-center gap-2 font-display text-xs text-foreground/60">
                <span className="size-2 rounded-full bg-ink/25" />
                Archived · Ticket sales closed
              </p>
              <Link
                to="/events#upcoming-events"
                className="button-primary w-full"
              >
                Find upcoming events{" "}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
      <section className="bg-surface-muted">
        <div className="page-shell section-space grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow mb-5">Previous event highlights</p>
            <h2 className="section-heading">
              Sound. Crowd.
              <br />
              Atmosphere.
            </h2>
            <p className="muted mt-6 max-w-md text-sm">
              Every space, every set, every detail is chosen with the feeling in
              mind. These highlights capture a little of what it felt like to be
              there.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <span className="flex items-center gap-2 rounded-full border border-foreground/15 px-4 py-2 font-display text-xs">
                <AudioLines size={16} aria-hidden="true" />
                Music & culture
              </span>
              <span className="flex items-center gap-2 rounded-full border border-foreground/15 px-4 py-2 font-display text-xs">
                <Camera size={16} aria-hidden="true" />
                The photo library
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <img
              src={assets.djxspecs}
              alt="The view from behind the DJ decks"
              width={853}
              height={1280}
              loading="lazy"
              className="h-72 w-full rounded-2xl object-cover sm:h-96"
            />
            <img
              src={assets.redCap}
              alt="A performer connecting with the crowd"
              width={853}
              height={1280}
              loading="lazy"
              className="mt-8 h-72 w-full rounded-2xl object-cover sm:h-96"
            />
          </div>
        </div>
      </section>
      <section className="page-shell section-space">
        <p className="eyebrow mb-4">Keep exploring</p>
        <h2 className="section-heading mb-9">More previous events.</h2>
        <EventCollection
          events={related}
          label="More previous Sunsowt events"
        />
      </section>
    </>
  );
};
export default Event;
