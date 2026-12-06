import type { EventCardData } from "../lib/events";
import EventCard from "./eventcard.component";
import Reveal from "./reveal.component";

interface EventCollectionProps {
  events: EventCardData[];
  label: string;
  updatedAt: number;
  scope: number;
  revision: number;
}

const EventCollection = ({ events, label, updatedAt, scope, revision }: EventCollectionProps) => (
  <ul className="event-collection" role="list" aria-label={label}>
    {events.map((event, index) => (
      <Reveal as="li" key={event.id} delay={Math.min(index, 3) * 0.05} className="min-w-0 snap-start">
        <EventCard event={event} updatedAt={updatedAt} scope={scope} revision={revision} />
      </Reveal>
    ))}
  </ul>
);

export default EventCollection;
