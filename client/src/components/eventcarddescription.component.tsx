import { forwardRef } from "react";

type EventCardDescriptionProps = {
  description: string;
};

const EventCardDescription = forwardRef<HTMLParagraphElement, EventCardDescriptionProps>(({ description }, ref) => {
  return (
    <p
      ref={ref}
      className="max-w-[38rem] text-[16px] leading-[1.5] sm:text-[17px] md:text-[20px] md:leading-[1.35]">
      {description}
    </p>
  );
});

EventCardDescription.displayName = "EventCardDescription";

export default EventCardDescription;
