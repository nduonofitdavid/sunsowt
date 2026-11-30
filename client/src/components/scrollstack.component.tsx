import { Children, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

const STACK_TOP = 96;
const STACK_STEP = 16;
const STACK_BOTTOM_SPACE = 24;

const ScrollStack = ({ children }: { children: ReactNode }) => {
  const stackRef = useRef<HTMLDivElement>(null);
  const [canStack, setCanStack] = useState(false);
  const cardCount = Children.count(children);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    const cards = Array.from(stack.children) as HTMLElement[];
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const desktopViewport = window.matchMedia("(min-width: 1024px)");
    const measure = () => {
      const tallestCard = Math.max(
        0,
        ...cards.map((card) => card.offsetHeight),
      );
      const lastOffset = STACK_TOP + Math.max(0, cards.length - 1) * STACK_STEP;
      // Keep compact rows in normal flow; stack only full desktop panels.
      setCanStack(
        desktopViewport.matches &&
          !motionPreference.matches &&
          tallestCard + lastOffset + STACK_BOTTOM_SPACE <= window.innerHeight,
      );
    };
    const observer = new ResizeObserver(measure);
    cards.forEach((card) => observer.observe(card));
    window.addEventListener("resize", measure);
    motionPreference.addEventListener("change", measure);
    desktopViewport.addEventListener("change", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      motionPreference.removeEventListener("change", measure);
      desktopViewport.removeEventListener("change", measure);
    };
  }, [cardCount]);

  return (
    <div
      ref={stackRef}
      className={`story-stack relative pb-2 ${canStack ? "can-stack" : ""}`}
    >
      {Children.map(children, (child, index) => (
        <div
          className="story-stack-card relative"
          style={
            {
              "--stack-offset": `${STACK_TOP + index * STACK_STEP}px`,
              zIndex: index + 1,
            } as CSSProperties
          }
        >
          {child}
        </div>
      ))}
    </div>
  );
};

export default ScrollStack;
