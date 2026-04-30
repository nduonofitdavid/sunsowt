import { motion } from "motion/react";
import { assets } from "../assets/assets";
import { ChevronRight } from "lucide-react";
import { NavLink } from "react-router-dom";
// import BlurCircle from "./blurcircle.component";

const InTheRoom = () => {
  const cornerTL = {
    horizontal: "top-0 left-0",
    vertical: "top-0 left-0",
    horizontalStyle: "w-40 h-0.5",
    verticalStyle: "w-0.5 h-70",
  };
  const cornerBR = {
    horizontal: "bottom-0 right-0",
    vertical: "bottom-0 right-0",
    horizontalStyle: "w-40 h-0.5",
    verticalStyle: "w-0.5 h-70",
  };

  return (
    <div className="text-white bg-black pt-30 pb-30">
      <div className="flex flex-col gap-2 pl-5 md:pl-[100px]">
        <p className="font-bold">In the room</p>
        <motion.div
          initial={{ width: "0px" }}
          animate={{ width: "145px" }}
          transition={{ duration: 3, ease: "easeInOut" }}
          className="border-primary border-2"
        />
        <p>moments from past editions.</p>
      </div>

      {/* Layout container */}
      <div
        className="
        flex flex-col 
        landscape-md:flex-row lg:flex-row 
        gap-3 mt-20 px-5 md:px-15 
        items-center landscape-md:items-start 
        justify-center
      "
      >
        {/* Large Image */}
        <div
          className="
          relative w-full 
          landscape-md:flex-1 
          aspect-square 
          bg-black overflow-hidden
        "
        >
          <motion.div
            className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.56), rgb(0, 0, 0)), url('${assets.rbTwoGuys}')`,
            }}
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />

          <motion.div
            className={`absolute ${cornerTL.horizontal} ${cornerTL.horizontalStyle} bg-orange-500 z-10`}
            initial={{ width: 40 }}
            animate={{ width: 160 }}
            transition={{ duration: 3, ease: "easeOut" }}
          />
          <motion.div
            className={`absolute ${cornerTL.vertical} ${cornerTL.verticalStyle} bg-orange-500 z-10`}
            initial={{ height: 10 }}
            animate={{ height: 280 }}
            transition={{ duration: 3, ease: "easeOut", delay: 1 }}
          />
        </div>

        {/* Grid Images */}
        <div
          className="
          flex flex-col gap-3 w-full 
          landscape-md:flex-1
        "
        >
          {/* Row 1 */}
          <div className="flex gap-3">
            {[assets.blackRedCap, assets.crazyGlasses].map((img, i) => (
              <div
                key={i}
                className="
                  relative w-full 
                  aspect-square 
                  wide:aspect-[4/3] 
                  ultra-wide:aspect-[16/10]
                  bg-black overflow-hidden
                "
              >
                <motion.div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.56), rgb(0, 0, 0)), url('${img}')`,
                  }}
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              </div>
            ))}
          </div>

          {/* Row 2 */}
          <div className="flex gap-3">
            {[assets.london, assets.redCap].map((img, i) => (
              <div
                key={i}
                className="
                  relative w-full 
                  aspect-square 
                  wide:aspect-[4/3] 
                  ultra-wide:aspect-[16/10]
                  bg-black overflow-hidden
                "
              >
                <motion.div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: `linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.56), rgb(0, 0, 0)), url('${img}')`,
                  }}
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />

                {i === 1 && (
                  <>
                    <motion.div
                      className={`absolute ${cornerBR.horizontal} ${cornerBR.horizontalStyle} bg-orange-500 z-10`}
                      initial={{ width: 40 }}
                      animate={{ width: 160 }}
                      transition={{ duration: 3, ease: "easeOut" }}
                    />
                    <motion.div
                      className={`absolute ${cornerBR.vertical} ${cornerBR.verticalStyle} bg-orange-500 z-10`}
                      initial={{ height: 10 }}
                      animate={{ height: 280 }}
                      transition={{ duration: 3, ease: "easeOut", delay: 1 }}
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* <BlurCircle /> */}
      {/* buy ticket side */}
      <div className="relative z-10 pt-30 ml-10 md:ml-20 sm:mt-6 lg:mt-4">
        <NavLink
          to={"/about"}
          className="inline-flex items-center text-primary hover:text-deep-primary duration-300 text-base sm:text-[18px] space-grotesk-bold"
        >
          <span>View gallery</span>
          <ChevronRight className="w-5 h-5 ml-1" />
        </NavLink>
      </div>
    </div>
  );
};

export default InTheRoom;
