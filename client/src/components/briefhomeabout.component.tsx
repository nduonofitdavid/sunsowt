import slimGlasses from "../assets/images/optimized/london2.webp";
import allRejoycing from "../assets/images/optimized/allrejoycing.webp";
import Reveal from "./reveal.component";

const BriefAbout = () => {
  return (
    <div className="bg-black space-grotesk w-full h-auto text-white pt-30 pb-20 px-10">
      <Reveal delay={2000} className="flex flex-col md:flex-row items-center justify-between gap-15">
        <div className="text-[20px] lg:text-[30px] md:w-[400px] lg:w-[900px]">
          <p>
            Sunsowt is an entertainment and brand-partnership company operating
            at the intersection of nightlife, cultuer, and commerce.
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

export default BriefAbout;
