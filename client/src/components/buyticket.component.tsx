import { motion } from "motion/react";
import type { EventCardPropsV } from "../types/interface";
import BuyTicketForm from "./buyticketform.component";

const BuyTicket = ({ event }: EventCardPropsV) => {
  return (
    <div className="bg-black text-white space-grotesk">
      <div className="flex flex-col gap-2 sm:pl-5 md:pl-10 lg:pl-[40px] xl:pl-[100px]">
        <p className="font-bold">secure your spot</p>
        <motion.div
          initial={{ width: "0px" }}
          animate={{ width: "145px" }}
          transition={{ duration: 3, ease: "easeInOut" }}
          className="border-primary border-2"
        />
      </div>
      <BuyTicketForm event={event} />
    </div>
  );
};

export default BuyTicket;
