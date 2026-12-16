import gsap from "gsap";
import TextPlugin from "gsap/TextPlugin";
import { useGSAP } from "@gsap/react";
import ScrambleTextPlugin from "gsap/ScrambleTextPlugin";

// components
import ladydj from "../assets/images/optimized/ladydj.webp";
import ladydjMobile from "../assets/images/optimized/ladydj-mobile.webp";

import { useRef } from "react";

gsap.registerPlugin(TextPlugin, ScrambleTextPlugin);

const AboutHero = () => {
  const textRef = useRef<HTMLHeadingElement>(null);

  useGSAP(() => {
    gsap.to(textRef.current, {
      duration: 1,
      scrambleText: {
        text: "ABOUT US.",
        chars: "#*!@#$%^&*()_+-=[]{}|;:',.<>/?`~",
        speed: 0.5,
      },
      overwrite: true,
      repeat: -1,
      repeatDelay: 1,
    })
  }, []);

  return (
    <section
      aria-labelledby="events-title"
      className="relative isolate flex min-h-[min(700px,100svh)] flex-col items-center justify-center overflow-hidden bg-ink text-white [--focus-color:var(--color-primary)] sm:min-h-[640px] lg:min-h-[min(820px,100svh)]"
    >
      <picture>
        <source
          media="(max-width: 767px)"
          srcSet={ladydjMobile}
          width={960}
          height={1280}
        />
        <img
          src={ladydj}
          alt="The dance floor at a Sunsowt night, filled with people beneath red stage lights"
          fetchPriority="high"
          width={2200}
          height={1237}
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
      </picture>
      <p>THE SUNSOWT STORY</p>
      <h1 ref={textRef} className="text-[50px] text-center">ABOUT US.</h1>
      <div className="hero-grain absolute inset-0 -z-10" />
    </section>
  );
};
export default AboutHero;
