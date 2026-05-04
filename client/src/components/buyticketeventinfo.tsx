import { Calendar, Clock, MapPin } from "lucide-react";
import type { EventCardPropsV } from "../types/interface";
import { getDate, getTime } from "../lib/dateTime";

const BuyTicketEventInfo = ({ event }: EventCardPropsV) => {
  return (
    <div>
      <img
        src={event.imagePath}
        alt="event image"
        className="h-[122px] w-[107px]"
      />
      <div>
        <p>{event.title}</p>
        <p>{event.description}</p>
        <div>
          <div>
            <div>
              <Calendar />
              <p>{getDate(event.date)}</p>
            </div>
            <div>
              <Clock />
              <p>
                {getTime(event.date)} - {getTime(event.endDate)}
              </p>
            </div>
            <div>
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
