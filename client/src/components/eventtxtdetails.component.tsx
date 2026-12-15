import { Calendar, Clock2, Globe, RotateCwFadingClock } from "lucide-react";
import { useEffect, useState } from "react";

interface EventCountdownProps {
  dateString: string;
  venue: string;
}

const TIMEZONE = "Africa/Lagos";

const getOrdinal = (day: number): string => {
  if (day >= 11 && day <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

const formatEventDate = (date: Date): string => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );
  return `${values.weekday} ${getOrdinal(Number(values.day))} ${values.month} ${values.year}`;
}

const formatEventTime = (date: Date): string => {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/\s/g, "");
}

const EventTextDetails = ({ dateString, venue }: EventCountdownProps) => {
  const targetDate = new Date(dateString);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  if (Number.isNaN(targetDate.getTime())) {
    return <p>Invalid event date</p>;
  }

  const difference = Math.max(0, targetDate.getTime() - now);
  const days = Math.floor(difference / (1000 * 60 * 60 * 24));
  const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((difference / (1000 * 60)) % 60);
  const seconds = Math.floor((difference / 1000) % 60);

  const pad = (value: number) => String(value).padStart(2, "0");

  return (
    <div className="event-details flex flex-col gap-2 text-[15px] bg-deep-gray px-5 py-3 rounded-md">
      <div className="event-row flex border-b-1 border-b-midnight-gray justify-between py-2">
        <Calendar />
        <span>{formatEventDate(targetDate)}</span>
      </div>

      <div className="event-row flex border-b-1 border-b-midnight-gray justify-between py-2">
        <Clock2 />
        <span>{formatEventTime(targetDate)}</span>
      </div>
      <div className="event-row flex border-b-1 border-b-midnight-gray justify-between py-2">
        <Globe />
        <span>{venue}</span>
      </div>
      <div className="event-row flex justify-between py-2">
        <RotateCwFadingClock />
        <span className="countdown">
          [{pad(days)}D : {pad(hours)}H : {pad(minutes)}M : {pad(seconds)}S]
        </span>
      </div>
    </div>
  );
}


export default EventTextDetails;