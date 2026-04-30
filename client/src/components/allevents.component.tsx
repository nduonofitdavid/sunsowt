import { ChevronDown } from "lucide-react";
import { dummyEventData } from "../assets/assets";
import EventCard from "./eventcard.component";

const AllEvents = () => {
  return (
    <div className="h-auto bg-black text-white">
      <div className="pt-30 pb-30 px-6 grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 justify-items-center">
        {dummyEventData.map((event, index) => (
          <EventCard event={event} index={index} key={index} />
        ))}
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
