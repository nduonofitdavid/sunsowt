import { motion } from "motion/react";

const FeaturedEvent = () => {
  return (
    <>
      <p className="font-bold">upcoming events</p>
      <motion.div
        initial={{ width: "0px" }}
        animate={{ width: "145px" }}
        transition={{ duration: 3, ease: "easeInOut" }}
        className="border-primary border-2"
      />
    </>
  );
};

export default FeaturedEvent