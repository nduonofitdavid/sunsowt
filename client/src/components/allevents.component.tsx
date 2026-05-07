import { ChevronDown } from "lucide-react";
import { dummyEventData } from "../assets/assets";
import EventCard from "./eventcard.component";
import { NavLink } from "react-router-dom";

const AllEvents = () => {
  return (
    <div className="h-auto bg-black text-white">
      <div className="flex items-center justify-center pt-20">
        <div className="mt-10 mb-20 md:mt-10 grid max-xs:grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-x-4.5 justify-items-center">
          {dummyEventData.map((event, index) => (
            <>
              <NavLink to={`/events/${event.id}`}>
                <EventCard key={index} index={index} event={event} />
              </NavLink>
            </>
          ))}
        </div>
      </div>
      <div className="flex justify-end px-15 pb-5 lg:pb-0 lg:py-7">
        <button className="flex gap-1 bg-none text-primary space-grotesk-bold">
          load more <ChevronDown className="text-primary" />
        </button>
      </div>
    </div>
  );
};

export default AllEvents;
