import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "./brand.component";
import Reveal from "./reveal.component";

const Footer = () => (
  <footer className="bg-canvas px-3 pb-3 text-white sm:px-5 sm:pb-5">
    <div className="rounded-3xl bg-black [--focus-color:var(--color-primary)]">
      <div className="page-shell py-9 sm:py-12">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <h2 className="max-w-xl font-display text-2xl leading-[1.15] tracking-[-.04em] sm:text-3xl">
            We’ll see you at the next one.
          </h2>
          <Link to="/events" className="button-primary self-start md:self-center">
            Explore events <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </Reveal>
        <Reveal className="mt-10 grid grid-cols-2 gap-8 sm:mt-12 lg:grid-cols-[2fr_1fr_1fr]" delay={0.08}>
          <div className="col-span-2 lg:col-span-1">
            <Brand light />
            <p className="mt-4 max-w-xs text-xs leading-6 text-white/70">
              Events by Sunsowt.
              <br />
              Planning and hosting for you.
            </p>
          </div>
          <div>
            <h3 className="mb-4 font-display text-xs font-medium text-white/60">
              Find your way
            </h3>
            <div className="flex flex-col items-start gap-1 text-xs leading-5 [&>a]:inline-flex [&>a]:min-h-9 [&>a]:items-center">
              <Link to="/events" className="hover:text-primary">Events</Link>
              <Link to="/about" className="hover:text-primary">Our story</Link>
              <Link to="/#in-the-room" className="hover:text-primary">In the room</Link>
            </div>
          </div>
          <div>
            <h3 className="mb-4 font-display text-xs font-medium text-white/60">
              Get together
            </h3>
            <div className="flex flex-col items-start gap-1 text-xs leading-5 [&>a]:inline-flex [&>a]:min-h-9 [&>a]:items-center">
              <Link to="/collaborate" className="hover:text-primary">Planning & partnerships</Link>
              <Link to="/contact-us" className="hover:text-primary">Contact us</Link>
            </div>
          </div>
        </Reveal>
        <div className="mt-9 flex flex-wrap items-center justify-between gap-3 text-[10px] leading-5 text-white/60">
          <p>© {new Date().getFullYear()} Sunsowt Entertainment</p>
          <p className="font-display">Made for the moment.</p>
        </div>
      </div>
    </div>
  </footer>
);
export default Footer;
