import type { EventCardData } from "../lib/events";
import EventCard from "./eventcard.component";

interface EventCollectionProps {
  events: EventCardData[];
  label: string;
}

const EventCollection = ({ events, label }: EventCollectionProps) => (
  <ul className="event-collection" role="list" aria-label={label}>
    {events.map((event) => (
      <li key={event.id} className="min-w-0 snap-start">
        <EventCard event={event} />
      </li>
    ))}
  </ul>
);

export default EventCollection;
