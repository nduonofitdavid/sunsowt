import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import ScrambleTextPlugin from "gsap/ScrambleTextPlugin";

import { MoveUpRight } from "lucide-react";
import type { LiveEvent } from "../lib/api";
import EventTextDetails from "./eventtxtdetails.component";
import EventBtn from "./eventbtn.component";

gsap.registerPlugin(ScrambleTextPlugin);


const getLocation = (location: string) => {
  const array = location.split(',');
  return array[array.length - 2];
}

const dateMonthMap: Record<number, string> = {
  1: 'JAN',
  2: 'FEB',
  3: 'MAR',
  4: 'APR',
  5: 'MAY',
  6: 'JUN',
  7: 'JUL',
  8: 'AUG',
  9: 'SEP',
  10: 'OCT',
  11: 'NOV',
  12: 'DEC'
}

const getDateNMonth = (date: string) => {
  const dateObj = new Date(date);
  return  `${dateObj.getDate()} ${dateMonthMap[dateObj.getMonth()]}`
}

interface CardProp {
  event: LiveEvent;
  updatedAt: number;
  scope: number;
  revision: number;
}

const UpcomingEventCard = ({event, updatedAt, scope, revision}: CardProp) => {
  const locTrim = getLocation(event.location);
  const dateMonth = getDateNMonth(event.start_date);
  console.log(locTrim);

  return (
    <div className="flex flex-col gap-10 md:gap-auto md:flex-row justify-evenly items-center monserat py-10">
      <div>
        <div>
          <h3 className="text-[50px] md:text-[80px] monserat-heavy">{event.title}</h3>
          <div className="flex gap-5">
            {[dateMonth, locTrim].map((item, key) => (
              <div className="flex items-center justify-center text-black bg-white text-sm w-[62px] px-1 " key={key}><p>{item}</p></div>
            ))}
          </div>
          <div className="text-[14px] w-[350px] md:w-[450px] py-4"><p>{event.description}</p></div>
          <EventTextDetails dateString={event.start_date} venue={event.location} />
          <div className="text-sm text-black flex gap-5 mt-5">
            <EventBtn text="VIEW EVENT" event={event} updatedAt={updatedAt} scope={scope} revision={revision}  />
            <EventBtn text="GET TICKETS" event={event} updatedAt={updatedAt} scope={scope} revision={revision}  />
          </div>
        </div>
      </div>
      <div className="h-[400px] md:h-[500px] overflow-hidden">
        <img src={event.image_path} width={400} loading="eager" alt="event-banner" />
      </div>
    </div>
  )
}

export default UpcomingEventCard;