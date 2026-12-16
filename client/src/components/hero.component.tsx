import gsap from "gsap";
import TextPlugin from "gsap/TextPlugin";

// components
import sunnyHeroMobile from "../assets/images/optimized/sunnyhero2mobile.webp";
import sunnyHero from "../assets/images/optimized/mergedbg.webp";
import sunNewWhite from "../assets/icons/sunnywhite2.svg";
import HeroFooter from "./herofooter.component";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(TextPlugin);

const Hero = () => {
  useGSAP(() => {
    gsap.fromTo(".utext", {
      opacity: 0,
      y: 20
    }, {
      opacity: 1,
      y: 0,
      delay: 0.5,
      stagger: 0.1
    });
  }, []);

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[min(700px,100svh)] flex-col justify-between overflow-hidden bg-ink pt-[var(--nav-clearance)] text-white [--focus-color:var(--color-primary)] sm:min-h-[640px] lg:min-h-[min(820px,100svh)]"
    >
      <picture>
        <source
          media="(max-width: 767px)"
          srcSet={sunnyHeroMobile}
          width={960}
          height={1280}
        />
        <img
          src={sunnyHero}
          alt="The dance floor at a Sunsowt night, filled with people beneath red stage lights"
          fetchPriority="high"
          width={2200}
          height={1237}
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
      </picture>
      <div className="hero-grain absolute inset-0 -z-10" />

      <div className="flex flex-col items-center justify-center">
        <div className="">
          <img
            src={sunNewWhite}
            alt="Sunsowt"
            height={400}
            width={400}
            className="h-auto w-[300px] sm:w-[400px]"
          />
        </div>
        <p className="utext">Not Just Events. A Movement</p>
        <p className="utext w-[350px] text-center sm:w-auto sm:text-left">
          Music. Crowd. Atmosphere. We create moments you don't forget.
        </p>
      </div>

      <HeroFooter showMSG={true} />
    </section>
  );
};
export default Hero;
