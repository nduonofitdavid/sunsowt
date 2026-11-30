import { ArrowUpRight, Asterisk } from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "./brand.component";

const Footer = () => (
  <footer className="bg-ink text-cream">
    <div className="page-shell">
      <div className="flex flex-col justify-between gap-8 border-b border-white/15 py-16 sm:py-20 md:flex-row md:items-center">
        <div>
          <p className="eyebrow mb-5 text-white/60">
            Make something worth remembering
          </p>
          <h2 className="font-display text-3xl leading-[1.1] tracking-[-.04em] sm:text-4xl lg:text-[40px]">
            Your next great night
            <br />
            starts <span className="text-primary">right here.</span>
          </h2>
        </div>
        <Link to="/events" className="button-primary self-start md:self-center">
          Explore events <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Brand light />
          <p className="mt-5 max-w-xs text-sm leading-7 text-white/50">
            Events by Sunsowt.
            <br />
            Planning and hosting for you.
          </p>
        </div>
        <div>
          <h3 className="mb-5 font-display text-xs tracking-widest text-white/55 uppercase">
            Find your way
          </h3>
          <div className="flex flex-col items-start gap-3 text-sm">
            <Link to="/events" className="hover:text-primary">
              Events
            </Link>
            <Link to="/about" className="hover:text-primary">
              Our story
            </Link>
            <Link to="/#in-the-room" className="hover:text-primary">
              In the room
            </Link>
          </div>
        </div>
        <div>
          <h3 className="mb-5 font-display text-xs tracking-widest text-white/55 uppercase">
            Get together
          </h3>
          <div className="flex flex-col items-start gap-3 text-sm">
            <Link to="/collaborate" className="hover:text-primary">
              Planning & partnerships
            </Link>
            <Link to="/contact-us" className="hover:text-primary">
              Contact us
            </Link>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 py-6 text-[11px] text-white/55">
        <p>© {new Date().getFullYear()} Sunsowt Entertainment</p>
        <p className="flex items-center gap-2 font-display">
          <Asterisk size={15} className="text-primary" aria-hidden="true" />{" "}
          Made for the moment.
        </p>
      </div>
    </div>
  </footer>
);
export default Footer;
