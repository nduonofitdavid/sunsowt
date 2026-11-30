import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { PreviousEvent } from "../lib/events";

const EventCard = ({ event }: { event: PreviousEvent }) => (
  <Link
    to={`/events/${event.id}`}
    className="group flex h-full min-w-0 flex-col rounded-2xl bg-white/65 transition-colors hover:bg-white"
    aria-label={`View ${event.title} highlights`}
  >
    <div className="relative isolate aspect-[16/10] overflow-hidden rounded-t-2xl bg-ink">
      <img
        src={event.imagePath}
        alt=""
        loading="lazy"
        width={853}
        height={1280}
        className="absolute inset-0 h-full w-full object-cover object-[center_35%] transition-transform duration-700 motion-safe:group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-linear-to-b from-black/30 to-transparent" />
      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        <span className="rounded-full bg-black/55 px-2.5 py-1.5 font-display text-[10px] text-white">
          {event.category}
        </span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-primary">
          <ArrowUpRight size={15} aria-hidden="true" />
        </span>
      </div>
    </div>
    <div className="flex flex-1 flex-col p-4">
      <p className="mb-2 font-display text-[10px] tracking-[.12em] text-deep-primary uppercase">
        {event.label}
      </p>
      <h3 className="min-h-[2.5em] line-clamp-2 font-display text-[17px] leading-[1.25] tracking-[-.025em]">
        {event.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-xs leading-5 text-ink/65">
        {event.description}
      </p>
      <span className="mt-auto inline-flex items-center gap-2 pt-4 font-display text-[11px] font-medium">
        View highlights <ArrowUpRight size={14} aria-hidden="true" />
      </span>
    </div>
  </Link>
);
export default EventCard;
