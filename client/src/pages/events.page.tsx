import { ArrowDownRight } from "lucide-react";
import UpcomingEvents from "../components/upcomingevents.component";
import PastEvents from "../components/pastevents.component";
import PhotoLibrary from "../components/photolibrary.component";
import Reveal from "../components/reveal.component";

const Events = () => (
  <>
    <section className="page-shell section-space">
      <Reveal immediate className="grid gap-8 lg:grid-cols-[1fr_300px] lg:items-end lg:gap-16">
        <h1 className="display-heading">Find your next <span className="text-deep-primary">night out.</span></h1>
        <div>
          <p className="muted max-w-md text-[13px]">Explore events created and hosted by Sunsowt. Find your next night out, or revisit our events through their photos.</p>
          <a href="#upcoming-events" className="mt-4 inline-flex min-h-11 items-center gap-2 font-display text-[13px] text-deep-primary hover:underline hover:underline-offset-4">See what’s coming up <ArrowDownRight size={17} aria-hidden="true" /></a>
        </div>
      </Reveal>
    </section>
    <UpcomingEvents />
    <PastEvents />
    <div id="previous-events"><PhotoLibrary /></div>
  </>
);
export default Events;
