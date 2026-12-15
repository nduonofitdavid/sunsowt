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
  <div className="flex flex-col gap-10 mt-20" role="list" aria-label={label}>
    {events.map((event, index) => (
      <Reveal key={event.id} delay={Math.min(index, 3) * 0.05} className="min-w-0 snap-start">
        <EventCard event={event} updatedAt={updatedAt} scope={scope} revision={revision} />
      </Reveal>
    ))}
  </div>
);

export default EventCollection;
