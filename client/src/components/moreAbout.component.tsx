import slimGlasses from "../assets/images/optimized/london2.webp";
import allRejoycing from "../assets/images/optimized/allrejoycing.webp";
import Reveal from "./reveal.component";

const MoreAbout = () => {
  return (
    <div className="bg-black space-grotesk w-full h-auto text-white pt-20 pb-20 px-10">
      <div className="flex flex-wrap items-center gap-2 pb-5 md:pb-0">
        {["PARTNERSHIPS", "EVENTS", "CREATIVES"].map((item, index) => (
          <span
            key={`${item}-${index}`}
            className="flex h-fit items-center justify-center bg-white px-3 py-1 font-mono text-[11px] uppercase leading-none text-black"
          >
            {item}
          </span>
        ))}
      </div>
      <Reveal
        delay={2000}
        className="flex flex-col md:flex-row items-center justify-between gap-15"
      >
        <div className="text-[20px] md:w-[400px] lg:w-[900px]">
          <p>
            SUNSOWT is a Nigeria-based event production company. We create urban
            events and festivals that are worth showing up for, built together
            with brands and sponsors. Every detail is intentional: the venue,
            the sound, the lighting, the crowd, and the identity that ties it
            all together.
          </p>
        </div>
        <div className="flex items-center justify-center">
          <img
            className="relative z-10 w-[150px] rounded-lg -rotate-[12deg] -mr-5 transition-transform duration-500 hover:-rotate-[20deg] hover:-translate-y-2"
            src={slimGlasses}
            alt="brief-about-img"
          />
          <img
            className="relative z-0 w-[150px] rounded-lg rotate-[12deg] transition-transform duration-500 hover:rotate-[20deg] hover:-translate-y-2"
            src={allRejoycing}
            alt="brief-about-img-2"
          />
        </div>
      </Reveal>
    </div>
  );
};

export default MoreAbout;
