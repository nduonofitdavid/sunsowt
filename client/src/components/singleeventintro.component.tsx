import type { EventCardPropsV } from "../types/interface";
import { Calendar, Clock, MapPin, Tickets } from "lucide-react";
import { getDate, getTime } from "../lib/dateTime";
import { motion } from "motion/react";
import { maxVal, minVal } from "../lib/utils";

const SingleEventIntro = ({ event }: EventCardPropsV) => {
  const corner1 = {
    horizontal: "top-0 left-0",
    vertical: "top-0 left-0",
    horizontalStyle: "w-40 h-0.5",
    verticalStyle: "w-0.5 h-70",
  };

  const corner2 = {
    horizontal: "bottom-0 right-0",
    vertical: "bottom-0 right-0",
    horizontalStyle: "w-40 h-0.5",
    verticalStyle: "w-0.5 h-70",
  };

  return (
    <div className="relative flex items-center justify-between z-50 text-white">
      <div className="text-white min-h-screen w-full">
        <div className="relative z-50 flex flex-col lg:flex-row items-center justify-center lg:items-stretch px-5 sm:px-9 md:px-20 py-8 lg:py-12">
          {/* IMAGE */}
          <div
            className="relative flex flex-col overflow-hidden group 
      w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg xl:max-w-[545px]
      h-64 sm:h-72 md:h-80 lg:h-96 xl:h-[517px] bg-black"
          >
            <motion.div
              className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat z-0"
              style={{
                backgroundImage: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.56), rgb(0, 0, 0)), url('${event.imagePath}')`,
              }}
              initial={{ scale: 1 }}
              whileHover={{ scale: 1.1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />

            <motion.div
              className={`absolute ${corner1.horizontal} ${corner1.horizontalStyle} bg-primary z-10`}
              initial={{ width: 40 }}
              animate={{ width: 160 }}
              transition={{ duration: 3 }}
            />

            <motion.div
              className={`absolute ${corner1.vertical} ${corner1.verticalStyle} bg-primary z-10`}
              initial={{ height: 10 }}
              animate={{ height: 280 }}
              transition={{ duration: 3, delay: 1 }}
            />
          </div>

          {/* <div className="ml-2 w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg xl:max-w-[545px]
      h-64 sm:h-72 md:h-80 lg:h-96 xl:h-[517px] bg-black flex xl:flex-col w-full">
            {[assets.london, assets.redCap].map((img, i) => (
              <div
                key={i}
                className="
                    relative
                    h-[205px]
                    w-[205px]
                    aspect-square
                    bg-black overflow-hidden
                  "
              >
                <motion.div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.56), rgb(0, 0, 0)), url('${img}')`,
                  }}
                  whileHover={{ scale: 1.1 }}
                />
              </div>
            ))}
          </div> */}

          {/* WRITEUP */}
          <div
            className="
      w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg xl:max-w-[545px]
      
      bg-[#070707] p-4 sm:p-5 md:p-6 flex flex-col justify-between relative
    "
          >
            <div>
              <div className="space-grotesk-bold pb-5 md:pb-0">
                <p className="text-lg sm:text-2xl md:text-[28px] lg:text-[30px] leading-tight mb-2">
                  {event.title}
                </p>
                <p className="text-xs sm:text-sm md:text-[12px] text-gray-text leading-relaxed">
                  {event.description}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-3 space-grotesk-bold">
              <div className="flex items-center px-2 sm:px-3 gap-2 min-h-[60px] sm:min-h-[70px] md:min-h-[74px] bg-gray-relaxed text-gray-text text-xs sm:text-sm">
                <Calendar size={18} className="sm:w-5 sm:h-5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs">date</p>
                  <p className="text-white text-xs sm:text-sm truncate">
                    {getDate(event.date)}
                  </p>
                </div>
              </div>

              <div className="flex items-center px-2 sm:px-3 gap-2 min-h-[60px] sm:min-h-[70px] md:min-h-[74px] bg-gray-relaxed text-gray-text text-xs sm:text-sm">
                <MapPin size={18} className="sm:w-5 sm:h-5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs">venue</p>
                  <p className="text-white text-xs sm:text-sm truncate">
                    {event.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center px-2 sm:px-3 gap-2 min-h-[60px] sm:min-h-[70px] md:min-h-[74px] bg-gray-relaxed text-gray-text text-xs sm:text-sm">
                <Clock size={18} className="sm:w-5 sm:h-5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs">time</p>
                  <p className="text-white text-xs sm:text-sm truncate">
                    {getTime(event.date)} - {getTime(event.endDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-center px-2 sm:px-3 gap-2 min-h-[60px] sm:min-h-[70px] md:min-h-[74px] bg-gray-relaxed text-gray-text text-xs sm:text-sm">
                <Tickets size={18} className="sm:w-5 sm:h-5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs">tickets</p>
                  <p className="text-white text-xs sm:text-sm truncate">
                    ₦{minVal(Object.values(event.prices))} - ₦{maxVal(Object.values(event.prices))}
                  </p>
                </div>
              </div>
            </div>

            <a href="#buy-ticket-form"><div className="flex items-center md:w-[280px] h-[67px] bg-primary hover:bg-deep-primary duration-300 transition-colors text-white font-bold mt-10 lg:mt-0 sm:py-2.5 md:py-3 text-sm sm:text-base text-left pl-10 tracking-wide">
              <p>secure your spot</p>
            </div></a>

            {/* Bottom-right corner border */}
            <motion.div
              className={`absolute ${corner2.horizontal} ${corner2.horizontalStyle} bg-primary z-10`}
              initial={{ width: 40 }}
              animate={{ width: 160 }}
              transition={{ duration: 3, delay: 0.2 }}
            />

            <motion.div
              className={`absolute ${corner2.vertical} ${corner2.verticalStyle} bg-primary z-10`}
              initial={{ height: 10 }}
              animate={{ height: 280 }}
              transition={{ duration: 3, delay: 1.2 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SingleEventIntro;
