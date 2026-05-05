import { Calendar, Clock, MapPin } from "lucide-react";
import type { EventCardPropsV } from "../types/interface";
import { getDate, getTime } from "../lib/dateTime";

const BuyTicketEventInfo = ({ event }: EventCardPropsV) => {
  return (
    <div className="flex items-center gap-2">
      <img
        src={event.imagePath}
        alt="event image"
        className="h-[80px] w-[80px] md:h-[100px] md:w-[100px] my-5"
      />
      <div className="flex flex-col gap-2">
        <p className="text-sm space-grotesk-bold">{event.title}</p>
        <p className="text-sm space-grotesk text-gray-text truncate w-[200px]">{event.description}</p>
        <div className="text-sm space-grotesk-bold hidden sm:block">
          <div className="flex gap-10">
            <div className="flex gap-1 items-center text-sm">
              <Calendar />
              <p className="text-xs">{getDate(event.date)}</p>
            </div>
            <div className="flex gap-1 items-center text-sm">
              <Clock />
              <p className="text-xs">
                {getTime(event.date)} - {getTime(event.endDate)}
              </p>
            </div>
            <div className="flex gap-1 items-center text-xs">
              <MapPin />
              <p>{event.location}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuyTicketEventInfo;
