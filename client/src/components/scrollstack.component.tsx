import { Children, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

const STACK_STEP = 12;
const STACK_BOTTOM_SPACE = 24;

const ScrollStack = ({ children }: { children: ReactNode }) => {
  const stackRef = useRef<HTMLDivElement>(null);
  const [canStack, setCanStack] = useState(false);
  const cardCount = Children.count(children);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    const cards = Array.from(stack.children) as HTMLElement[];
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const measure = () => {
      const stackTop = (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-clearance")) || 88) + 8;
      const tallestCard = Math.max(0, ...cards.map((card) => card.offsetHeight));
      const lastOffset = stackTop + Math.max(0, cards.length - 1) * STACK_STEP;
      const viewportHeight = Math.min(window.innerHeight, window.visualViewport?.height ?? window.innerHeight);
      // Short viewports and enlarged text keep every card in normal flow.
      setCanStack(!motionPreference.matches && tallestCard + lastOffset + STACK_BOTTOM_SPACE <= viewportHeight);
    };
    const observer = new ResizeObserver(measure);
    cards.forEach((card) => observer.observe(card));
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    motionPreference.addEventListener("change", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      motionPreference.removeEventListener("change", measure);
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
              "--stack-offset": `calc(var(--nav-clearance) + ${8 + index * STACK_STEP}px)`,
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
