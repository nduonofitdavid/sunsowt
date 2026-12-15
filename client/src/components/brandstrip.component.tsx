import { useEffect, useRef, useState } from "react";

const messages = [
  "Good music",
  "Better company",
  "Unforgettable nights",
  "The Sunsowt feeling",
];

const BrandStrip = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    const group = groupRef.current;
    if (!viewport || !group) return;

    const measure = () => {
      setIsOverflowing(group.scrollWidth > viewport.clientWidth + 1);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(group);
    measure();
    return () => observer.disconnect();
  }, []);

  const renderMessages = () =>
    messages.map((message) => (
      <span key={message} className="shrink-0 text-white">{message}</span>
    ));

  return (
    <div
      className="flex items-center bg-primary text-ink"
      role="region"
      aria-label="The Sunsowt feeling"
    >
      <div
        ref={viewportRef}
        className={`brand-strip-window min-w-0 flex-1 overflow-hidden py-4 ${isOverflowing ? "is-overflowing" : ""}`}
      >
        <div className="brand-strip-track">
          <div ref={groupRef} className="brand-strip-group">
            {renderMessages()}
          </div>
          {isOverflowing && (
            <div
              aria-hidden="true"
              className="brand-strip-group brand-strip-duplicate"
            >
              {renderMessages()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default BrandStrip;
