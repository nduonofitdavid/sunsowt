import { ArrowUpRight, Asterisk } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "../assets/images/hero-wide.webp";
import heroMobile from "../assets/images/hero-mobile.webp";

const Hero = () => (
  <section
    aria-labelledby="hero-title"
    className="relative isolate flex min-h-[660px] flex-col justify-end overflow-hidden bg-ink text-white sm:min-h-[740px] lg:min-h-[min(820px,calc(100svh-80px))]"
  >
    <picture>
      <source media="(max-width: 767px)" srcSet={heroMobile} />
      <img
        src={heroImage}
        alt="A crowd with hands raised beneath the lights at an outdoor concert"
        fetchPriority="high"
        width={2200}
        height={1468}
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[62%_center]"
      />
    </picture>
    <div className="hero-grain absolute inset-0 -z-10" />
    <div className="hero-copy page-shell relative flex flex-1 flex-col justify-center py-20 lg:py-24">
      <p className="eyebrow mb-7 text-white/85">Sunsowt Entertainment</p>
      <h1
        id="hero-title"
        className="max-w-4xl font-display text-[clamp(2.5rem,6.2vw,5.5rem)] leading-[1.04] font-semibold tracking-[-.055em]"
      >
        Good nights.
        <br />
        Great <span className="text-primary">stories.</span>
      </h1>
      <p className="mt-6 max-w-[350px] text-[13px] leading-7 text-white/75">
        We’re an entertainment company bringing music, people, and culture
        together. Join our events, or let’s plan and host yours.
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
      <div
        aria-hidden="true"
        className="absolute right-[7%] bottom-28 hidden size-36 rotate-12 items-center justify-center rounded-full border border-white/40 bg-white/5 backdrop-blur-sm xl:flex"
      >
        <span className="absolute top-5 text-[9px] tracking-[.19em] uppercase">
          Made to be felt
        </span>
        <Asterisk size={64} strokeWidth={1} className="text-primary" />
        <span className="absolute bottom-5 text-[9px] tracking-[.19em] uppercase">
          The Sunsowt way
        </span>
      </div>
    </div>
    <div className="page-shell flex flex-wrap items-center justify-between gap-3 py-6 text-[10px] tracking-[.15em] uppercase text-white/60">
      <span>Music. Nightlife. Culture.</span>
      <span className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-primary" />
        More than a night out.
      </span>
    </div>
  </section>
);
export default Hero;
