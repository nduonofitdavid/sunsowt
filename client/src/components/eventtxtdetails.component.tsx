import { useEffect, useState } from "react";
import { Calendar, Clock, ClockFading, MapPin  } from "lucide-react";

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
};

const formatEventDate = (date: Date): string => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${values.weekday} ${getOrdinal(Number(values.day))} ${values.month} ${values.year}`;
};

const formatEventTime = (date: Date): string => {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/\s/g, "");
};

const EventTextDetails = ({ dateString, venue }: EventCountdownProps) => {
  const targetDate = new Date(dateString);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const target = targetDate.getTime();

    if (Date.now() >= target) return;

    const interval = setInterval(() => {
      const currentTime = Date.now();

      setNow(currentTime);

      if (currentTime >= target) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [dateString]);

  if (Number.isNaN(targetDate.getTime())) {
    return <p>Invalid event date</p>;
  }

  const difference = Math.max(0, targetDate.getTime() - now);
  const hasStarted = now >= targetDate.getTime();
  const days = Math.floor(difference / (1000 * 60 * 60 * 24));
  const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((difference / (1000 * 60)) % 60);
  const seconds = Math.floor((difference / 1000) % 60);

  const pad = (value: number) => String(value).padStart(2, "0");

  return (
    <div className="event-details flex flex-col gap-2 text-[15px] py-3 rounded-md">
      <div className="event-row flex gap-3 items-center py-2">
        <span className="text-sm"><Calendar /></span>
        <span>{formatEventDate(targetDate)}</span>
      </div>

      <div className="event-row flex items-center gap-2 py-2">
        <span className="text-sm"><Clock /></span>
        <span>{formatEventTime(targetDate)}</span>
      </div>
      <div className="event-row flex items-center gap-2  py-2">
        <span className="text-sm"><MapPin / ></span>
        <span>{venue}</span>
      </div>
      <div className="event-row flex items-center gap-2 py-2">
        <span className="text-sm"><ClockFading /></span>
        <span
          className={`countdown ${
            hasStarted ? "text-green-400 font-semibold" : ""
          }`}
        >
          {hasStarted
            ? "DOORS ARE OPEN"
            : `[${pad(days)}D : ${pad(hours)}H : ${pad(minutes)}M : ${pad(seconds)}S]`}
        </span>
      </div>
    </div>
  );
};

export default EventTextDetails;
