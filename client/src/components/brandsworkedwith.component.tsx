
import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

import sunWhite from "../assets/icons/sunnewW.svg";
import airtelWhite from "../assets/icons/airtel white.svg";
import pullWhite from "../assets/icons/pull-afrika-logo-white.svg";
import foteWhte from "../assets/icons/fifthoftheeight-white.svg";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const brands = [
  { src: sunWhite, name: "Sunsowt" },
  { src: airtelWhite, name: "Airtel" },
  { src: pullWhite, name: "Pull Afrika" },
  { src: foteWhte, name: "Fifth of the Eight" },
];

type DragState = {
  pointerId: number;
  lastX: number;
};

const BrandsWorkedWith = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstGroupRef = useRef<HTMLDivElement | null>(null);

  const positionRef = useRef<number>(0);
  const groupWidthRef = useRef<number>(0);

  const setTrackXRef = useRef<((value: number) => void) | null>(null);

  const dragRef = useRef<DragState | null>(null);
  const lastDragDeltaRef = useRef<number>(0);
  const momentumTweenRef = useRef<gsap.core.Tween | null>(null);

  // Keep the track position within one complete group.
  const setTrackPosition = (nextX: number): void => {
    const width = groupWidthRef.current;

    if (!width || !setTrackXRef.current) return;

    const wrappedX = (((nextX % width) + width) % width) - width;

    positionRef.current = wrappedX;
    setTrackXRef.current(wrappedX);
  };

  useGSAP(
    () => {
      const section = sectionRef.current;
      const track = trackRef.current;
      const firstGroup = firstGroupRef.current;

      if (!section || !track || !firstGroup) return;

      // Use quickSetter for efficient updates.
      // @ts-expect-error
      setTrackXRef.current = gsap.quickSetter(track, "x", "px");

      // Measure one complete group of logos.
      const measureGroup = (): void => {
        const width = firstGroup.getBoundingClientRect().width;

        if (!width) return;

        groupWidthRef.current = width;
        setTrackPosition(-width);
      };

      measureGroup();

      // Recalculate the group width on responsive resizing.
      const resizeObserver = new ResizeObserver(measureGroup);
      resizeObserver.observe(firstGroup);

      // Move the logos according to the user's scroll direction.
      let previousScroll = window.scrollY;

      const scrollTrigger = ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",

        onEnter: (self) => {
          previousScroll = self.scroll();
        },

        onEnterBack: (self) => {
          previousScroll = self.scroll();
        },

        onUpdate: (self) => {
          const currentScroll = self.scroll();
          const scrollDelta = currentScroll - previousScroll;

          previousScroll = currentScroll;

          // Do not interfere with manual dragging or momentum.
          if (dragRef.current || momentumTweenRef.current?.isActive()) {
            return;
          }

          // Down = left, up = right.
          const scrollSensitivity = 0.7;

          setTrackPosition(
            positionRef.current - scrollDelta * scrollSensitivity
          );
        },
      });

      return () => {
        resizeObserver.disconnect();
        scrollTrigger.kill();

        momentumTweenRef.current?.kill();
        momentumTweenRef.current = null;

        setTrackXRef.current = null;
      };
    },
    { scope: sectionRef }
  );

  // Start dragging.
  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>
  ): void => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    momentumTweenRef.current?.kill();
    momentumTweenRef.current = null;

    dragRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
    };

    lastDragDeltaRef.current = 0;

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  // Move the track as the user drags.
  const handlePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>
  ): void => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const delta = event.clientX - drag.lastX;

    drag.lastX = event.clientX;
    lastDragDeltaRef.current = delta;

    setTrackPosition(positionRef.current + delta);
  };

  // Release the drag and apply momentum.
  const handlePointerUp = (
    event: ReactPointerEvent<HTMLDivElement>
  ): void => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;

    const distance = gsap.utils.clamp(
      -480,
      480,
      lastDragDeltaRef.current * 10
    );

    if (Math.abs(distance) < 5) return;

    const momentum = {
      x: positionRef.current,
    };

    momentumTweenRef.current = gsap.to(momentum, {
      x: momentum.x + distance,
      duration: 0.7,
      ease: "power3.out",

      onUpdate: () => {
        setTrackPosition(momentum.x);
      },

      onComplete: () => {
        momentumTweenRef.current = null;
      },
    });
  };

  const handlePointerCancel = (
    _event: ReactPointerEvent<HTMLDivElement>
  ): void => {
    dragRef.current = null;
  };

  return (
    <section
      ref={sectionRef}
      id="partnered-with"
      className="bg-black border-t-1 border-t-midnight-gray py-10"
    >
      <h3 className="monserat-heavy text-center">TRUSTED BY</h3>

      <div
        className="mt-25 overflow-hidden cursor-grab active:cursor-grabbing select-none"
        style={{ touchAction: "pan-y" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handlePointerCancel}
      >
        <div
          ref={trackRef}
          className="flex w-max will-change-transform"
        >
          {[0, 1, 2].map((copy) => (
            <div
              key={copy}
              ref={copy === 0 ? firstGroupRef : null}
              aria-hidden={copy !== 0}
              className="flex shrink-0 items-center gap-24 px-12"
            >
              {brands.map((brand) => (
                <div
                  key={`${copy}-${brand.name}`}
                  className="flex w-[150px] shrink-0 items-center justify-center"
                >
                  <img
                    src={brand.src}
                    alt={copy === 0 ? brand.name : ""}
                    draggable={false}
                    className="max-h-70 w-full object-contain pointer-events-none"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BrandsWorkedWith;
