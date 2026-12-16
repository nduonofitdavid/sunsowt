import gsap from "gsap";
import ScrambleTextPlugin from "gsap/ScrambleTextPlugin";

import { useRef } from "react";
import { MoveUpRight } from "lucide-react";
import type { LiveEvent } from "../lib/api";
import { Link } from "react-router-dom";
import { rememberResource } from "../lib/resource-cache";

gsap.registerPlugin(ScrambleTextPlugin);

interface EventBTNProp {
  text: string;
  event: LiveEvent;
  updatedAt: number;
  scope: number;
  revision: number;
}

const EventBtn = ({ text, event, updatedAt, scope, revision }: EventBTNProp) => {
  const textRef = useRef<HTMLSpanElement>(null);
  const arrowRef = useRef<SVGSVGElement>(null);

  const handleMouseEnter = () => {
    if (!textRef.current) return;

    gsap.to(textRef.current, {
      duration: 0.8,
      scrambleText: {
        text: text,
        chars: "upperCase",
        speed: 0.5,
      },
      overwrite: true,
    });

    gsap.to(arrowRef.current, {
      x: 0,
      y: 0,
      duration: 0.3,
      ease: "power2.out",
    });
  };

  const handleMouseLeave = () => {
    gsap.to(arrowRef.current, {
      x: 0,
      y: 0,
      duration: 0.3,
      ease: "power2.out",
    });
  };

  return (
    <Link 
      to={`/events/live/${event.id}`}
      onClick={() => rememberResource(`/events/${event.id}`, event, updatedAt, scope, revision)}
    >
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="bg-white py-2 w-[130px] hover:bg-primary hover:text-white duration-500 monserat text-black flex items-center justify-center gap-3"
      >
        <span ref={textRef} className="text-sm">{text}</span>
        <MoveUpRight ref={arrowRef} size={13} />
      </div>
    </Link>
  );
};

export default EventBtn;
