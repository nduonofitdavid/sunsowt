import { motion } from "motion/react";
import { assets } from "../assets/assets";
import { ChevronRight } from "lucide-react";
import { NavLink } from "react-router-dom";
import BlurCircle from "./blurcircle.component";

const InTheRoom = () => {
  // const cornerTL = {
  //   horizontal: "top-0 left-0",
  //   vertical: "top-0 left-0",
  //   horizontalStyle: "h-1",
  //   verticalStyle: "w-1",
  // };
  // const cornerBR = {
  //   horizontal: "bottom-0 right-0",
  //   vertical: "bottom-0 right-0",
  //   horizontalStyle: "h-1",
  //   verticalStyle: "w-1",
  // };

  return (
    <div className="text-white bg-black py-16 sm:py-20 md:py-24 lg:py-30">
      <div className="flex flex-col gap-2 px-5 sm:px-8 md:px-12 lg:px-20">
        <p className="font-bold text-base sm:text-lg">In the room</p>
        <motion.div
          initial={{ width: "0px" }}
          animate={{ width: "145px" }}
          transition={{ duration: 3, ease: "easeInOut" }}
          className="border-primary border-2"
        />
        <p className="text-sm sm:text-base text-gray-text">
          moments from past editions.
        </p>
      </div>
      <BlurCircle />
      {/* Layout container */}
      <div
        className="
      flex flex-wrap relative z-50
      justify-center
      gap-2 sm:gap-3 md:gap-4 mt-12 sm:mt-16 md:mt-20 lg:mt-24 px-5 sm:px-6 md:px-8 lg:px-12
    "
      >
        {/* Grid Images */}
        <div
          className="
        flex flex-wrap justify-center gap-2 sm:gap-3 md:gap-4
        w-full max-w-xs sm:max-w-md md:max-w-2xl lg:max-w-5xl
      "
        >
          {/* Column */}
          {[assets.ladydj, assets.djxspecs].map((img, i) => (
            <div
              key={i}
              className="
            relative
            w-[calc(50%-4px)] sm:w-[140px]
            md:w-[160px]
            lg:w-[200px]
            xl:w-[280px]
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
                transition={{ duration: 0.4, ease: "easeOut" }}
              />

              {i === 0 && (
                <>
                  <motion.div
                    className="absolute top-0 left-0 bg-primary z-10"
                    style={{ height: "2px" }}
                    initial={{ width: "20%" }}
                    animate={{ width: "80%" }}
                    transition={{ duration: 3 }}
                  />
                  <motion.div
                    className="absolute top-0 left-0 bg-primary z-10"
                    style={{ width: "2px" }}
                    initial={{ height: "20%" }}
                    animate={{ height: "80%" }}
                    transition={{ duration: 3, delay: 1 }}
                  />
                </>
              )}
            </div>
          ))}

          {[assets.blackRedCap, assets.crazyGlasses].map((img, i) => (
            <div
              key={i}
              className="
            relative
            w-[calc(50%-4px)] sm:w-[140px]
            md:w-[160px]
            lg:w-[200px]
            xl:w-[280px]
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

          {[assets.london, assets.redCap].map((img, i) => (
            <div
              key={i}
              className="
            relative
            w-[calc(50%-4px)] sm:w-[140px]
            md:w-[160px]
            lg:w-[200px]
            xl:w-[280px]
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

              {i === 1 && (
                <>
                  <motion.div
                    className="absolute bottom-0 right-0 bg-primary z-10"
                    style={{ height: "2px" }}
                    initial={{ width: "20%" }}
                    animate={{ width: "80%" }}
                    transition={{ duration: 3 }}
                  />
                  <motion.div
                    className="absolute bottom-0 right-0 bg-primary z-10"
                    style={{ width: "2px" }}
                    initial={{ height: "20%" }}
                    animate={{ height: "80%" }}
                    transition={{ duration: 3, delay: 1 }}
                  />
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="relative z-10 pt-12 sm:pt-16 md:pt-20 lg:pt-24 px-5 sm:px-6 md:px-8 lg:px-15">
        <NavLink
          to={"/about"}
          className="inline-flex items-center text-primary hover:text-deep-primary duration-300 text-sm sm:text-base lg:text-[18px] space-grotesk-bold"
        >
          <span className="text-sm md:text-md">View gallery</span>
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 ml-1" />
        </NavLink>
      </div>
    </div>
  );
};

export default InTheRoom;
