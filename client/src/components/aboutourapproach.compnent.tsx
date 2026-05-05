import { motion } from "motion/react";
import { assets } from "../assets/assets";
import BlurCircle from "./blurcircle.component";

const AboutOurApproach = () => {
  const corner = {
    horizontal: "top-0 left-0",
    vertical: "top-0 left-0",
    horizontalStyle: "w-40 h-0.5",
    verticalStyle: "w-0.5 h-70",
  };

  return (
    <div className="bg-black w-full text-white">
      <div className="relative z-60 flex flex-col lg:flex-row items-center justify-center lg:items-stretch px-5 sm:px-9 md:px-20 py-8 lg:py-12">
        {/* IMAGE */}
        <div
          className="relative flex flex-col overflow-hidden group 
      w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg xl:max-w-[545px]
      h-64 sm:h-72 md:h-80 lg:h-96 xl:h-[417px] bg-black"
        >
          <motion.div
            className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat z-0"
            style={{
              backgroundImage: `url('${assets.rednightdance}')`,
            }}
            initial={{ scale: 1 }}
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />

          <motion.div
            className={`absolute ${corner.horizontal} ${corner.horizontalStyle} bg-primary z-10`}
            initial={{ width: 40 }}
            animate={{ width: 160 }}
            transition={{ duration: 3 }}
          />

          <motion.div
            className={`absolute ${corner.vertical} ${corner.verticalStyle} bg-primary z-10`}
            initial={{ height: 10 }}
            animate={{ height: 280 }}
            transition={{ duration: 3, delay: 1 }}
          />
        </div>

        {/* WRITEUP */}
        <div
          className="
      w-full z-60 max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg xl:max-w-[545px]
      
      bg-[#070707] p-4 sm:p-5 md:p-6 relative flex flex-col justify-center gap-7 bg-dark-gray
    " 
        >
          <div>
            <div className="flex items-center gap-2 text-primary pb-4 sm:mb-3">
              <span className="text-xs sm:text-lg font-medium">
                our approach
              </span>
            </div>

            <div className="space-grotesk-bold pb-5 md:pb-0">
              <p className="space-grotesk-bold text-xl lg:text-3xl">
                Build around the <br /> room's energy.
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-text">
              We start with the feeling we want the crowd to have, and work
              backwards from there. Venue, lighting, lineup, timing, every
              choice is in service of the atmosphere. That's not how most events
              are run. It's how ours are.
            </p>
          </div>
        </div>
        <BlurCircle className="right-0 bottom-0" />
      </div>
    </div>
  );
};

export default AboutOurApproach;
