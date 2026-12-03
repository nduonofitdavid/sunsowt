import type { EventCardData } from "../lib/events";
import EventCard from "./eventcard.component";

interface EventCollectionProps {
  events: EventCardData[];
  label: string;
  updatedAt: number;
  scope: number;
  revision: number;
}

const EventCollection = ({ events, label, updatedAt, scope, revision }: EventCollectionProps) => (
  <ul className="event-collection" role="list" aria-label={label}>
    {events.map((event) => (
      <li key={event.id} className="min-w-0 snap-start">
        <EventCard event={event} updatedAt={updatedAt} scope={scope} revision={revision} />
      </li>
    ))}
  </ul>
);

export default EventCollection;
