import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { assets } from "../assets/assets";

const photos = [
  {
    src: assets.rednightdance,
    alt: "Guests dancing under red lights",
    label: "All in the feeling",
    className: "row-span-2",
  },
  {
    src: assets.djxspecs,
    alt: "A DJ at the mixing desk",
    label: "Behind the decks",
    className: "",
  },
  {
    src: assets.redCap,
    alt: "A performer raising a hand to the crowd",
    label: "Turn it up",
    className: "",
  },
  {
    src: assets.london,
    alt: "A musician performing under blue stage lights",
    label: "In the moment",
    className: "",
  },
  {
    src: assets.blackRedCap,
    alt: "A guest smiling with a hand raised",
    label: "Your kind of people",
    className: "",
  },
];
const InTheRoom = () => (
  <section
    id="in-the-room"
    className="section-space bg-surface-muted"
    aria-labelledby="gallery-title"
  >
    <div className="page-shell">
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-4">In the room</p>
          <h2 id="gallery-title" className="section-heading">
            You had to be there.
          </h2>
        </div>
        <p className="muted max-w-xs text-[13px]">
          A few frames. A little of the feeling.
          <br />
          Moments from our world.
        </p>
      </div>
      <div className="grid auto-rows-[170px] grid-cols-2 gap-3 sm:auto-rows-[220px] lg:grid-cols-3 lg:gap-4">
        {photos.map(({ src, alt, label, className }) => (
          <figure
            key={src}
            className={`gallery-tile group relative isolate overflow-hidden rounded-2xl bg-ink ${className}`}
          >
            <img
              src={src}
              alt={alt}
              loading="lazy"
              width={853}
              height={1280}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/65 via-transparent to-transparent" />
            <figcaption className="absolute right-4 bottom-4 left-4 font-display text-[11px] text-white sm:text-xs">
              {label}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link
          to="/events#previous-events"
          className="inline-flex min-h-11 items-center gap-3 font-display text-[13px] font-medium hover:text-deep-primary"
        >
          See previous events <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  </section>
);
export default InTheRoom;
