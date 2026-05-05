import { Calendar, Clock, MapPin } from "lucide-react";
import type { EventCardPropsV } from "../types/interface";
import { getDate, getTime } from "../lib/dateTime";

const BuyTicketEventInfo = ({ event }: EventCardPropsV) => {
  return (
    <div className="flex items-center gap-2">
      <img
        src={event.imagePath}
        alt="event image"
        className="h-[100px] w-[100px]"
      />
      <div className="flex flex-col gap-2">
        <p className="text-sm space-grotesk-bold">{event.title}</p>
        <p className="text-sm space-grotesk text-gray-text truncate w-[300px]">{event.description}</p>
        <div className="text-sm space-grotesk-bold">
          <div className="flex gap-10">
            <div className="flex gap-1 items-center text-sm">
              <Calendar />
              <p>{getDate(event.date)}</p>
            </div>
            <div className="flex gap-1 items-center text-sm">
              <Clock />
              <p>
                {getTime(event.date)} - {getTime(event.endDate)}
              </p>
            </div>
            <div className="flex gap-1 items-center text-sm">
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
