import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import homeBG2 from "../assets/images/optimized/homebg2-wide.webp";
import homeBG2Mobile from "../assets/images/optimized/homebg2-mobile.webp";

const Hero = () => (
  <section
    aria-labelledby="hero-title"
    className="relative isolate flex min-h-[min(700px,100svh)] flex-col justify-end overflow-hidden bg-ink pt-[var(--nav-clearance)] text-white [--focus-color:var(--color-primary)] sm:min-h-[640px] lg:min-h-[min(820px,100svh)]"
  >
    <picture>
      <source media="(max-width: 767px)" srcSet={homeBG2Mobile} width={960} height={1280} />
      <img
        src={homeBG2}
        alt="The dance floor at a Sunsowt night, filled with people beneath red stage lights"
        fetchPriority="high"
        width={2200}
        height={1237}
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
    </picture>
    <div className="hero-grain absolute inset-0 -z-10" />
    <div className="hero-copy page-shell relative flex flex-1 flex-col justify-center py-20 lg:py-24">
      <p className="mb-6 font-display text-xs font-medium text-white/80">Events by Sunsowt Entertainment</p>
      <h1
        id="hero-title"
        className="max-w-4xl font-display text-[clamp(2.5rem,6.2vw,5.5rem)] leading-[1.04] font-semibold tracking-[-.055em]"
      >
        See you on
        <br />
        the dance floor.
      </h1>
      <p className="mt-6 max-w-[350px] text-[13px] leading-7 text-white/90">
        DJ sets, late nights, and a room full of your people. Come to a Sunsowt
        event, or let’s plan and host one together.
      </p>
      <div className="mt-9 flex flex-wrap items-center gap-4 sm:gap-6">
        <Link to="/events" className="button-primary">
          Explore events <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
        <Link
          to="/collaborate"
          className="inline-flex min-h-12 items-center gap-2 font-display text-[13px] transition-colors hover:text-primary"
        >
          Plan an event <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
    <div className="page-shell flex flex-wrap items-center justify-between gap-3 py-6 font-display text-xs text-white/80">
      <span>Music, nightlife & culture</span>
      <Link to="/about" className="inline-flex min-h-11 items-center gap-2 hover:text-white">Meet Sunsowt <ArrowUpRight size={14} aria-hidden="true" /></Link>
    </div>
  </section>
);
export default Hero;
