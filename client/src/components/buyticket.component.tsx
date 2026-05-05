import { motion } from "motion/react";
import type { EventCardPropsV } from "../types/interface";
import BuyTicketForm from "./buyticketform.component";
import { assets } from "../assets/assets";

const BuyTicket = ({ event }: EventCardPropsV) => {
  return (
    <div className="bg-black text-white space-grotesk pt-20">
      <div className="flex flex-col gap-2 pl-5 sm:pl-5 md:pl-10 lg:pl-[40px] xl:pl-[100px]">
        <p className="font-bold">secure your spot</p>
        <motion.div
          initial={{ width: "0px" }}
          animate={{ width: "145px" }}
          transition={{ duration: 3, ease: "easeInOut" }}
          className="border-primary border-2"
        />
      </div>
      <div className="pt-20 flex items-center justify-evenly">
        <BuyTicketForm event={event} />
        <div className="hidden md:flex flex-col gap-2 items-center">
          <img src={assets.sunWhiteScale} className="h-[90px]" />
          <p>Not Just Events. A Movement.</p>
        </div>
      </div>
    </div>
  );
};

export default BuyTicket;
