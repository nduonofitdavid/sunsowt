import { NavLink } from "react-router-dom";
import { assets } from "../assets/assets";
import BlackGradient from "./blackgradient.component";

const Hero = () => {
  return (
    <div
      className="flex flex-col  justify-center items-center h-[100vh] w-full bg-black bg-cover bg-no-repeat text-white"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.67), rgba(0, 0, 0, 0.57)), url('${assets.heroBgPath}')`,
      }}
    >
      <div className="flex flex-col items-center justify-center">
        <img src={assets.sunWhiteScale} alt="sunsowt-logo" className="h-[60px] lg:h-[90px]" />
        <p className="garet-font font-bold text-center">Not Just Events. A Movement.</p>
        <p className="garet-font text-center w-[350px] sm:w-[400px] md:w-full">
          Music. Crowd. Atmosphere. We create moments you don’t forget.
        </p>
        <div className="flex gap-5 md:gap-10 mt-[30px]">
            <div className="h-[60px] w-[130px] sm:w-[150px] md:w-[237px] bg-primary hover:bg-deep-primary duration-300 flex items-center justify-center garet-heavy"><NavLink to={'/events'}>explore events</NavLink></div>
            <div className="h-[60px] w-[130px] sm:w-[150px] md:w-[237px] transparent hover:bg-black/50 duration-300 border border-[2px] border-white flex items-center justify-center garet-heavy"><NavLink to={'/events'}>watch reels</NavLink></div>
        </div>
      </div>
      <BlackGradient dir="t"/>
    </div>
  );
};

export default Hero;
