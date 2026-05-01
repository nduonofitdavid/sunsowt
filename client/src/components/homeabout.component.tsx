import { motion } from "motion/react";
import { assets } from "../assets/assets";
import { NavLink } from "react-router-dom";
import { ChevronRight } from "lucide-react";

const HomeAbout = () => {
  const corner = {
    horizontal: "bottom-0 right-0",
    vertical: "bottom-0 right-0",
    horizontalStyle: "w-40 h-0.5",
    verticalStyle: "w-0.5 h-70",
  };

  return (
    <div className="bg-gradient-to-b lg:bg-gradient-to-r from-deep-gray from-50% to-black to-50% min-h-screen xl:h-[884px] text-white flex flex-col lg:flex-row items-center justify-between px-10 py-10 lg:py-0 lg:px-0">
      <div className="w-full lg:w-1/2 lg:pl-10 xl:pl-20 2xl:pl-30">
        <div className="flex flex-col gap-2 ml-5 lg:ml-0">
          <p className="space-grotesk-bold text-sm sm:text-base">
            "We don&apos;t just host events. <br />
            We shape nightlife and youth culture."
          </p>
          <motion.div
            initial={{ width: "0px" }}
            animate={{ width: "100%" }}
            transition={{ duration: 3, ease: "easeInOut" }}
            className="border-primary border-2 max-w-[200px] sm:max-w-[250px] md:max-w-[300px]"
          />
        </div>
        <div className="relative flex flex-col overflow-hidden group max-w-[300px] max-h-[350px] lg:max-h-[512px]  sm:max-w-[350px] md:max-w-[400px] xl:max-w-[545px] aspect-square xl:aspect-[545/517] bg-black mt-6 sm:mt-10 mb-6 sm:mb-10 mx-auto lg:mx-0">
          {/* Background Image Layer (Zooms on Hover) */}
          <motion.div
            className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat z-0"
            style={{
              backgroundImage: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.56), rgb(0, 0, 0)), url('${assets.waleTurnTable}')`,
            }}
            initial={{ scale: 1 }}
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />

          {/* Corner Decorations */}
          <motion.div
            className={`absolute ${corner.horizontal} ${corner.horizontalStyle} bg-orange-500 z-10`}
            aria-hidden="true"
            initial={{ width: 40 }}
            animate={{ width: 160 }}
            transition={{ duration: 3, ease: "easeOut" }}
          />

          <motion.div
            className={`absolute ${corner.vertical} ${corner.verticalStyle} bg-orange-500 z-10`}
            aria-hidden="true"
            initial={{ height: 10 }}
            animate={{ height: 280 }}
            transition={{ duration: 3, ease: "easeOut", delay: 1 }}
          />
        </div>
      </div>
      <div className="flex flex-col pl-10 justify-center gap-6 sm:gap-8 lg:gap-10 px-5 py-10 lg:py-0 lg:pl-12 xl:pl-20">
        <div className="flex items-center gap-1 mt-25 sm:mt-0">
          <p className="text-primary text-base sm:text-lg lg:text-[20px] space-grotesk-bold">
            The
          </p>
          <img
            src={assets.sunWhiteScale}
            alt="sunsowt logo"
            className="h-4 sm:h-[18px]"
          />
          <p className="text-primary text-base sm:text-lg lg:text-[20px] space-grotesk-bold">
            way
          </p>
        </div>
        <div>
          <p className="text-xl sm:text-2xl lg:text-[26px] space-grotesk-bold leading-tight">
            Sound, crowd,
            <br />
            atmosphere.
            <br />
            That&apos;s the formula.
          </p>
        </div>
        <div className="max-w-full lg:max-w-lg xl:max-w-xl 2xl:max-w-[648px]">
          <p className="text-gray-text space-grotesk text-sm sm:text-base leading-relaxed">
            We build events from the feeling backwards. Every venue is chosen
            for its energy. Every DJ is chosen for the crowd. Every detail is
            set to make sure you leave changed.
          </p>
        </div>
        <div className="relative z-10 mt-4 sm:mt-6 lg:mt-4 pb-3">
          <NavLink
            to={"/about"}
            className="inline-flex items-center text-primary hover:text-deep-primary duration-300 text-base sm:text-[18px] space-grotesk-bold"
          >
            <span>Discover our story</span>
            <ChevronRight className="w-5 h-5 ml-1" />
          </NavLink>
        </div>
      </div>
    </div>
  );
};

export default HomeAbout;
