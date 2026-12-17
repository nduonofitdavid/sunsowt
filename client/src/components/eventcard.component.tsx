import { useCallback, useLayoutEffect, useRef, useState } from "react";

import gsap from "gsap";
import { Flip } from "gsap/Flip";

import type { EventCardData } from "../lib/events";
import { getLocation, getDateNMonth } from "../lib/date-formatter";

import EventCardHeading from "./eventcardheading.component";
import EventCardToggle from "./eventcardtoggle.component";
import EventCardDescription from "./eventcarddescription.component";
import EventCardGallery from "./eventcardgallery.component";
import EventBtn from "./eventbtn.component";

gsap.registerPlugin(Flip);

type EventCardProps = {
  event: EventCardData;
  updatedAt: number;
  scope: number;
  revision: number;
};

const EventCard = ({ event, updatedAt, scope, revision }: EventCardProps) => {
  const [expanded, setExpanded] = useState(false);

  const galleryRef = useRef<HTMLDivElement | null>(null);

  const galleryItemsRef = useRef<(HTMLDivElement | null)[]>([]);

  const pendingFlipState = useRef<ReturnType<typeof Flip.getState> | null>(
    null,
  );

  const descriptionRef = useRef<HTMLParagraphElement | null>(null);

  const actionRef = useRef<HTMLAnchorElement | null>(null);

  const dateMonth = getDateNMonth(event.resource.start_date);

  const location = getLocation(event.resource.location);

  const description = event.description?.trim() || event.resource.description?.trim() || "";

  const galleryImages = event.resource.gallery_images?.filter(Boolean) ?? [];

  const images =
    galleryImages.length > 0
      ? galleryImages
      : [event.imagePath || event.resource.image_path].filter(Boolean);

  const setGalleryRef = useCallback((node: HTMLDivElement | null) => {
    galleryRef.current = node;
  }, []);

  const setGalleryItemRef = useCallback(
    (index: number, node: HTMLDivElement | null) => {
      galleryItemsRef.current[index] = node;
    },
    [],
  );

  const handleToggle = () => {
    const targets = [galleryRef.current, ...galleryItemsRef.current].filter(
      (node): node is HTMLDivElement => node !== null,
    );

    if (targets.length > 0) {
      pendingFlipState.current = Flip.getState(targets);
    }

    setExpanded((current) => !current);
  };

  useLayoutEffect(() => {
    const previousState = pendingFlipState.current;

    pendingFlipState.current = null;

    const targets = [galleryRef.current, ...galleryItemsRef.current].filter(
      (node): node is HTMLDivElement => node !== null,
    );

    let flipTween: gsap.core.Timeline | undefined;

    if (previousState && targets.length > 0) {
      flipTween = Flip.from(previousState, {
        targets,
        duration: 0.85,
        ease: "power3.inOut",
        scale: true,
        nested: true,
        stagger: 0.025,
      });
    }

    let revealTween: gsap.core.Tween | undefined;

    if (expanded) {
      // @ts-expect-error
      const revealElements = [descriptionRef.current, actionRef.current].filter((element): element is HTMLElement => element !== null);

      if (revealElements.length > 0) {
        revealTween = gsap.fromTo(
          revealElements,
          {
            autoAlpha: 0,
            y: 18,
          },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.08,
            delay: 0.12,
            ease: "power2.out",
          },
        );
      }
    }

    return () => {
      flipTween?.kill();
      revealTween?.kill();
    };
  }, [expanded]);

  return (
    <section
      className={`
        grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-5 border-y border-y-midnight-gray py-6 text-white
        md:grid-cols-12 md:gap-x-8 md:gap-y-5 md:py-10 px-7
        ${expanded ? "md:min-h-[570px] md:items-start" : "md:min-h-[300px] md:items-center"}
      `}
    >
      {/* Heading */}
      <div
        className="col-start-1 row-start-1 self-start md:col-start-1 md:col-span-4"
      >
        <EventCardHeading
          title={event.title}
          date={dateMonth}
          location={location}
          expanded={expanded}
        />
      </div>

      {/* Expand / collapse */}
      <div
        className="col-start-2 row-start-1 self-start md:col-start-5 md:col-span-2"
      >
        <EventCardToggle expanded={expanded} onClick={handleToggle} />
      </div>

      {/* Description */}
      {expanded && description && (
        <div
          className="col-span-2 row-start-2 min-w-0 md:col-start-9 md:col-span-4 md:row-start-1"
        >
          <EventCardDescription
            ref={descriptionRef}
            description={description}
          />
        </div>
      )}

      {/* View event */}
      {expanded && (
        <div
          className="col-span-2 row-start-3 md:col-start-1 md:col-span-2 md:row-start-2"
        >
          <EventBtn text={"VIEW EVENT"} event={event.resource} updatedAt={updatedAt} scope={scope} revision={revision} />
        </div>
      )}

      {/* Horizontal gallery */}
      <EventCardGallery
        eventId={event.id}
        title={event.title}
        images={images}
        expanded={expanded}
        galleryRef={setGalleryRef}
        setImageRef={setGalleryItemRef}
      />
    </section>
  );
};

export default EventCard;
