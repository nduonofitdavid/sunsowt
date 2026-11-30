import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
const NotFound = () => (
  <section className="page-shell section-space flex min-h-[60svh] flex-col items-start justify-center">
    <p className="eyebrow mb-6">404 · A little off the dance floor</p>
    <h1 className="display-heading">
      Let’s get you
      <br />
      back in the room.
    </h1>
    <p className="muted mt-6 mb-8 max-w-md text-sm">
      We couldn’t find that page. Find your next event or head back home.
    </p>
    <Link to="/" className="button-primary">
      Back to home <ArrowUpRight size={17} aria-hidden="true" />
    </Link>
  </section>
);
export default NotFound;
