import { useRef, type PointerEvent } from "react";

type EventCardGalleryProps = {
  eventId: string;
  title: string;
  images: string[];
  expanded: boolean;
  galleryRef: (node: HTMLDivElement | null) => void;
  setImageRef: (index: number, node: HTMLDivElement | null) => void;
};

type DragState = {
  pointerId: number;
  startX: number;
  startScrollLeft: number;
};

const expandedWidths = [
  "md:w-[32vw] md:max-w-[470px]",
  "md:w-[40vw] md:max-w-[575px]",
  "md:w-[25vw] md:max-w-[360px]",
];

const EventCardGallery = ({eventId, title, images, expanded, galleryRef, setImageRef}: EventCardGalleryProps) => {
  const dragRef = useRef<DragState | null>(null);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {

    if (!expanded || event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }

    const element = event.currentTarget;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: element.scrollLeft,
    };

    element.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const distance = event.clientX - drag.startX;

    event.currentTarget.scrollLeft = drag.startScrollLeft - distance;

    if (Math.abs(distance) > 3) {
      event.preventDefault();
    }
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) {
      return;
    }

    dragRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  if (!images.length) return null;

  return (
    <div
      ref={galleryRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      onDragStart={(event) => event.preventDefault()}
      aria-label={`${title} photo gallery`}
      tabIndex={0}
      className={`col-span-2 w-full min-w-0 ${expanded ? `row-start-4 h-[228px] overflow-x-hidden overflow-y-hidden cursor-grab active:cursor-grabbing snap-x snap-mandatory sm:h-[280px] md:col-start-1 md:col-span-12 md:row-start-3 md:h-[322px]` : `row-start-2 h-[112px] overflow-hidden md:col-start-7 md:col-span-6 md:row-start-1 md:h-[218px] md:self-center`}`}
    >
      <div className="flex h-full w-max items-stretch gap-2">
        {images.map((image, index) => {
          const expandedWidth = expandedWidths[index % expandedWidths.length];
          const sizeClass = expanded ? `h-full w-[78vw] flex-shrink-0 snap-start sm:w-[55vw] ${expandedWidth}` : `h-full w-[42vw] flex-shrink-0 sm:w-[220px] md:w-[clamp(120px,16vw,220px)]`;

          return (
            <div
              key={`${eventId}-${index}`}
              ref={(node) => setImageRef(index, node)}
              data-flip-id={`${eventId}-gallery-${index}`}
              className={`group relative overflow-hidden bg-[#171717] ${sizeClass}`}
            >
              <img
                src={image}
                alt={`${title} gallery image ${index + 1}`}
                draggable={false}
                loading={index < 3 ? "eager" : "lazy"}
                decoding="async"
                className="pointer-events-none h-full w-full select-none object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EventCardGallery;
