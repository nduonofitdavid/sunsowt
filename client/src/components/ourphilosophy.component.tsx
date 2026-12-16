import { useRef } from "react";

import guyOnDeck from "../assets/images/optimized/djxspecs.webp";
import waleDark from "../assets/images/optimized/waledark1.webp";
import redCap from "../assets/images/optimized/redcap.webp";

import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const OurPhilosophy = () => {
  const divRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.fromTo(
        ".stagger-me",
        {
          opacity: 0,
          y: 25,
        },
        {
          opacity: 1,
          y: 0,
          stagger: 0.3,
          duration: 1.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: divRef.current,
            start: "top 90%",
            once: true,
          },
        },
      );
    },
    { scope: divRef },
  );

  return (
    <section
      className="
        flex flex-col xl:flex-row
        items-center xl:items-stretch
        gap-[clamp(2.5rem,4vw,4rem)]
        bg-black
        px-[clamp(1.25rem,4vw,4rem)]
        pt-[clamp(5rem,9vw,7.5rem)]
        pb-[clamp(2.5rem,5vw,4rem)]
      "
    >
      {/* Text and supporting images */}
      <div
        className="
          flex flex-col justify-between
          gap-16 xl:gap-0
          w-full xl:w-[45%]
          xl:min-h-[clamp(34rem,52vw,46rem)]
        "
      >
        <div>
          <h2 className="mb-[clamp(1.25rem,2vw,2rem)] text-[clamp(0.875rem,1.2vw,1.125rem)]">
            OUR PHILOSOPHY
          </h2>

          <div className="flex items-center gap-[clamp(1rem,3vw,2.5rem)]">
            <img
              src={waleDark}
              className="h-[clamp(8rem,15vw,13.75rem)] w-auto max-w-[48%] object-contain"
              loading="lazy"
              alt="Wale Dark"
            />

            <img
              src={redCap}
              className="h-[clamp(8rem,15vw,13.75rem)] w-auto max-w-[48%] object-contain"
              loading="lazy"
              alt="Red Cap Guy"
            />
          </div>
        </div>

        <div ref={divRef}>
          <h2
            className="
              text-[clamp(1.875rem,3.5vw,3.125rem)]
              leading-[1.1]
              monserat-heavy
              stagger-me
            "
          >
            Every detail is intentional
          </h2>

          <p
            className="
              text-[clamp(1rem,1.25vw,1.25rem)]
              leading-relaxed
              mt-[clamp(1rem,1.5vw,1.5rem)]
              xl:text-right
              stagger-me
            "
          >
            We do not just throw events. We design experiences with a clear
            identity, built to be remembered by the crowd and backed by brands
            proud to be part of them. Every event is built with this in mind:
            the right venue, the right sound, the right crowd density and the
            right brand ecosystem. Partners do not buy space on a flyer. They
            become part of the moment.
          </p>
        </div>
      </div>

      {/* Main image */}
      <div className="w-full xl:w-[55%] flex items-center xl:justify-end">
        <img
          src={guyOnDeck}
          alt="Guy on deck"
          loading="lazy"
          className="block w-full h-auto object-contain"
        />
      </div>
    </section>
  );
};

export default OurPhilosophy;
