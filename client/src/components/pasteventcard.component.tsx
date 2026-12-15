import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { EventCardData } from "../lib/events";
import { interactiveCardSurface } from "../lib/ui-styles";
import { rememberResource } from "../lib/resource-cache";

const PastEventCard = ({event, updatedAt, scope, revision,}: {event: EventCardData; updatedAt: number; scope: number; revision: number;}) => {
  

  return (
    <Link
      to={event.href}
      onClick={() =>
        rememberResource(
          `/events/${event.id}`,
          event.resource,
          updatedAt,
          scope,
          revision,
        )
      }
      className={`${interactiveCardSurface} group flex h-full min-w-0 flex-col rounded-2xl`}
      aria-label={`${event.action}: ${event.title}`}
    >
      <div className="relative isolate aspect-[16/10] overflow-hidden rounded-t-2xl bg-ink">
        <img
          src={event.imagePath}
          alt=""
          loading="lazy"
          decoding="async"
          width={853}
          height={1280}
          className="absolute inset-0 h-full w-full object-cover object-[center_35%] transition-transform duration-700 motion-safe:group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-linear-to-b from-black/30 to-transparent" />
        <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
          <span className="rounded-full bg-black/55 px-2.5 py-1 font-display text-[10px] text-white">
            {event.category}
          </span>
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-primary sm:size-7">
            <ArrowUpRight size={15} aria-hidden="true" />
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="mb-1.5 font-display text-[10px] tracking-[.1em] text-deep-primary uppercase">
          {event.label}
        </p>
        <h3 className="line-clamp-2 font-display text-[15px] leading-[1.25] tracking-[-.025em] sm:text-[17px]">
          {event.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-[11px] leading-[1.6] text-subtle sm:text-xs">
          {event.description}
        </p>
        <span className="mt-auto inline-flex items-center gap-2 pt-3 font-display text-[11px] font-medium text-deep-primary sm:pt-4 sm:text-xs">
          {event.action} <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
};

export default PastEventCard;
