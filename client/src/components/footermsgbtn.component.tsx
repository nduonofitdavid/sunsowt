import gsap from "gsap";
import ScrambleTextPlugin from "gsap/ScrambleTextPlugin";

import { useRef } from "react";
import { MoveUpRight } from "lucide-react";

gsap.registerPlugin(ScrambleTextPlugin);

const FooterMSGBTN = () => {
  const textRef = useRef<HTMLSpanElement>(null);
  const arrowRef = useRef<SVGSVGElement>(null);

  const handleMouseEnter = () => {
    if (!textRef.current) return;

    gsap.to(textRef.current, {
      duration: 0.8,
      scrambleText: {
        text: "SEND A MESSAGE",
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
    <a href="mailto:sunsowt@gmail.com">
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="bg-white py-2 w-fit px-2 hover:bg-primary hover:text-white duration-500 monserat text-black flex items-center justify-center gap-3"
      >
        <span ref={textRef} className="text-sm">SEND A MESSAGE</span>
        <MoveUpRight ref={arrowRef} size={13} />
      </div>
    </a>
  );
};

export default FooterMSGBTN;
