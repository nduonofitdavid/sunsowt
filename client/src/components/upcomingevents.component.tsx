import { dummyEventData } from "../assets/assets";
import EventCard from "./eventcard.component";
import { motion } from "motion/react";

const UpcomingEvents = () => {
  return (
    <div className="bg-black h-auto text-white pt-30 pb-20 p-5">
      <div className="flex flex-col gap-2 sm:pl-5 md:pl-10 lg:pl-[40px] xl:pl-[100px]">
        <p className="font-bold">upcoming events</p>
        <motion.div
          initial={{ width: "0px" }}
          animate={{ width: "145px" }}
          transition={{ duration: 3, ease: "easeInOut" }}
          className="border-primary border-2"
        />
        <p className="text-sm md:text-md md:w-[450px]">
          Don't miss what's about to go down. Your next unforgettable night
          starts here.
        </p>
      </div>
      <div className="flex items-center justify-center">
        <div className="mt-10 mb-20 md:mt-30 grid max-xs:grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-x-4.5 justify-items-center">
          {dummyEventData.map((event, index) => (
            <>
              <EventCard key={index} index={index} event={event} />
            </>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UpcomingEvents;
