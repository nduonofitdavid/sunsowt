import { motion } from "motion/react";
import BlurCircle from "./blurcircle.component";
import { partnershipTiers } from "../assets/assets";
import PartnershipCardComponent from "./partnershipcard.component";

const PartnershipTiers = () => {
    return (
        <div className="bg-black text-white space-grotesk">
            <div className="px-5 py-10 sm:px-9 md:px-20 pt-20 relative">
                <BlurCircle className="right-0" />
                <p className="font-bold text-sm sm:text-base pb-1">partnership tiers</p>
                <motion.div
                    initial={{ width: "0px" }}
                    animate={{ width: "145px" }}
                    transition={{ duration: 3, ease: "easeInOut" }}
                    className="border-primary border-2"
                />
                <p className="pt-1 font-bold text-sm sm:text-lg space-grotesk-bold">How we work together.</p>
            </div>
            <motion.div
                initial={{
                    marginTop: "100px"
                }}
                animate={{
                    marginTop: "0px"
                }}
                transition={{
                    duration: 1.5,
                    ease: "easeInOut"
                }}
                className="flex items-center justify-center pt-20 pb-30">
                <div className="grid gap-x-10 gap-y-10 xl:gap-y-0 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {partnershipTiers.map((tier) => (
                        <PartnershipCardComponent partnership={tier} key={tier.id} />
                    ))}
                </div>
            </motion.div>
        </div>
    );
};

export default PartnershipTiers;
