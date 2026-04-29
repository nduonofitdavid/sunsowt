import { Calendar, Clock, Tickets, MapPin, ChevronRight } from "lucide-react";
import { type EventCardProps } from "../types/interface";
import { getDate, getTime } from "../lib/dateTime.ts";
import { NavLink } from "react-router-dom";
import { motion } from "motion/react";

const EventCard = ({ event, index }: EventCardProps) => {
  const cornerPosition = index % 3;

  const getCornerClasses = () => {
    switch (cornerPosition) {
      case 0: // top-left
        return {
          horizontal: "top-0 left-0",
          vertical: "top-0 left-0",
          horizontalStyle: "w-40 h-0.5",
          verticalStyle: "w-0.5 h-70",
        };
      case 1: // bottom-right
        return {
          horizontal: "bottom-0 right-0",
          vertical: "bottom-0 right-0",
          horizontalStyle: "w-40 h-0.5",
          verticalStyle: "w-0.5 h-70",
        };
      case 2: // top-right
        return {
          horizontal: "top-0 right-0",
          vertical: "top-0 right-0",
          horizontalStyle: "w-40 h-0.5",
          verticalStyle: "w-0.5 h-70",
        };
      default:
        return {
          horizontal: "top-0 left-0",
          vertical: "top-0 left-0",
          horizontalStyle: "w-16 h-0.5",
          verticalStyle: "w-0.5 h-16",
        };
    }
  };

  const corner = getCornerClasses();

  return (
    <div className="relative flex flex-col overflow-hidden group landscape-md:h-[10px] md:h-[561px] sm:w-[335px] md:w-[376px] bg-black mt-10 mb-10">
      {/* Background Image Layer (Zooms on Hover) */}
      <motion.div
        className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat z-0"
        style={{
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.56), rgb(0, 0, 0)), url('${event.imagePath}')`,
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

      {/* Content */}
      <div className="relative z-10 md:w-[352px] h-[178px] mt-80 ml-7">
        <p className="space-grotesk-bold text-[34px]">{event.title}</p>

        <div className="space-grotesk-bold text-gray-text w-[246px] text-[14px]">
          <p>
            Lorem Ipsum is simply dummy text of the Lorem Ipsum is simply dummy
            text of the{" "}
          </p>
        </div>

        <div className="flex gap-15">
          <div className="mt-2">
            <div className="flex gap-2 items-center jusitify-center">
              <MapPin />
              <p className="text-[12px] space-grotesk-bold text-gray-text">
                {event.location}
              </p>
            </div>

            <div className="flex gap-2 items-center jusitify-center mt-2">
              <Tickets />
              <p className="text-[12px] space-grotesk-bold text-gray-text">
                ₦{event.minPrice} - ₦{event.maxPrice}
              </p>
            </div>
          </div>

          <div className="mt-2">
            <div className="flex gap-2 items-center jusitify-center">
              <Calendar />
              <p className="text-[12px] space-grotesk-bold text-gray-text">
                {getDate(event.date)}
              </p>
            </div>

            <div className="flex gap-2 items-center jusitify-center mt-2">
              <Clock />
              <p className="text-[12px] space-grotesk-bold text-gray-text">
                {getTime(event.date)} - {getTime(event.endDate)} WAT
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="relative z-10 flex text-right items-right justify-end mt-12 pb-3 md:mt-4 mr-5">
        <NavLink
          to={`/events/${event.id}`}
          className="flex text-primary hover:text-deep-primary duration-300 text-[16px] space-grotesk-bold"
        >
          <span>buy tickets </span>
          <ChevronRight />
        </NavLink>
      </div>
    </div>
  );
};

export default EventCard;
