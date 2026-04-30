import { dummyEventData } from "../assets/assets";
import EventCard from "./eventcard.component";
import { motion } from "motion/react";

const UpcomingEvents = () => {
  return (
    <div className="bg-black h-auto text-white pt-30 pb-20 p-5">
      <div className="flex flex-col gap-2 md:pl-[100px]">
        <p className="font-bold">upcoming events</p>
        <motion.div
          initial={{ width: "0px" }}
          animate={{ width: "145px" }}
          transition={{ duration: 3, ease: "easeInOut" }}
          className="border-primary border-2"
        />
        <p className="md:w-[450px]">
          Don't miss what's about to go down. Your next unforgettable night
          starts here.
        </p>
      </div>
      <div className="mt-10 md:mt-30 grid grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 justify-items-center">
        {dummyEventData.map((event, index) => (
          <EventCard key={index} index={index} event={event} />
        ))}
      </div>
    </div>
  );
};

export default UpcomingEvents;

