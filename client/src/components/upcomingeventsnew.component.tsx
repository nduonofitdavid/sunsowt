import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import TextPlugin from "gsap/TextPlugin";

import type { LiveEvent } from "../lib/api";
import { useApiResource } from "../hooks/useApiResource";
import { eventResourceMaxAge } from "../lib/events";
import UpcomingEventCard from "./upcomingevent.component";
import Reveal from "./reveal.component";

gsap.registerPlugin(TextPlugin);

//body, headers, method, redirect?
const UpcomingEventsNew = () => {
  const {data, loading, error, reload, updatedAt, scope, revision } = useApiResource<LiveEvent[]>('/events?limit=1', {maxAge: eventResourceMaxAge});
  if (!loading && !error && !data?.length) return null;

  const upEvent = (data || [])[0];

  useGSAP(() => {

  }, []);

  return (
    <div className="px-5 md:px-8 pt-10 bg-black">
      <p className="text-[15px] text-center monserat-heavy">UPCOMING EVENT</p>
      {loading ? (
        <p className="py-6 text-sm text-subtle" role="status">Loading past events…</p>
      ) : error ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-subtle" role="alert">
          <p>Past events could not be loaded.</p>
          <button type="button" onClick={reload} className="min-h-11 underline underline-offset-4 hover:text-foreground">Try again</button>
        </div>
      ) : !upEvent ? (
        <p className="text-sm text-subtle">There are no more past events on this page. Return to the previous page to keep browsing.</p>
      ) : (
        <Reveal>
          <UpcomingEventCard event={upEvent} updatedAt={updatedAt} scope={scope} revision={revision} />
        </Reveal>
      )}
    </div>
  );
};

export default UpcomingEventsNew;
