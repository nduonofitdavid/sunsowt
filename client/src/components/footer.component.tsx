import { NavLink, useLocation } from "react-router-dom";
import { assets, footerSocials } from "../assets/assets";
import { useEffect, useState } from "react";

const Footer = () => {
  const date = new Date();
  const location = useLocation();
  const [showGradient, setShowGradient] = useState<boolean>(true);

  useEffect(() => {
    if (location.pathname === "/about" || location.pathname === "/collaborate") {
      setShowGradient(false);
    } else {
      setShowGradient(true);
    }
  }, [location]);

  return (
    <footer className="w-full bg-dark-gray text-white">
      {showGradient ? <div className="h-32 w-full bg-gradient-to-b from-black to-transparent from-30% to-70%"></div> : <div className="pt-10"></div>}
      <div className="ml-6 md:ml-17">
        <img
          src={assets.sunWhiteScale}
          alt="sunsowt-logo"
          className="h-[25px] mb-3"
        />
        <div className="flex flex-col text-gray-text text-space-grotesk-bold text-[16px]">
          {[
            "/events",
            "/experience",
            "/collaborate",
            "/contact",
            "/careers",
          ].map((link, index) => (
            <NavLink key={index} to={link}>
              {link.replace("/", "")}
            </NavLink>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2 md:gap-0 md:flex-row justify-between mt-6 mb-6 ml-6 mr-6 md:ml-17 md:mr-17">
        <div className="flex gap-7 text-sm">
          {footerSocials.map((social, index) => {
            console.log(social.link);
            return (
              <NavLink to={social.link} key={index}>
                <img src={social.icon} alt={`${social.name} link`} />
              </NavLink>
            );
          })}
        </div>
        <p className="space-grotesk text-gray-text">&copy; {date.getFullYear()} Sunsowt Entertainment</p>
      </div>
    </footer>
  );
};

export default Footer;
