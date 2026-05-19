import { NavLink } from "react-router-dom";
import { contactSocials } from "../assets/assets";
import { ChevronRight } from "lucide-react";
import { motion } from "motion/react";

const ContactUsSocials = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative z-60 mt-15 md:mt-19 px-3 min-xs:px-9 md:px-0 py-10 lg:py-0 mx-5 mr-7 sm:ml-0  md:h-[428px] md:w-[350px] lg:w-[470px] text-white border border-gray-text rounded rounded-md bg-dark-gray rounded space-grotesk flex flex-col items-center justify-center"
    >
      <div>
        <p className="text-primary text-sm lg:text-lg">Also find us here</p>
        <p className="text-xl lg:text-2xl">Follow the energy.</p>
        <div>
          {contactSocials.map((social, index) => (
            <div
              className={`${index === 1 && "border-b border-t border-gray-text"} flex items-center justify-between py-5 w-[270px] lg:w-[358px]`}
            >
              <div className="flex gap-3">
                <div className="flex items-center h-[46px] w-[46px] rounded justify-center bg-primary/30">
                  <img src={social.icon} alt={`${social.name}-icon`} />
                </div>
                <div>
                  <p className="space-grotesk-bold text-sm lg:text-base">
                    {social.name}
                  </p>
                  <p className="text-gray-text text-sm lg:text-base">
                    {social.handle}
                  </p>
                </div>
              </div>
              <NavLink to={social.link} className={"text-primary"}>
                <div className="flex gap-3 text-sm lg:text-base">
                  <p>{social.action}</p>{" "}
                  <ChevronRight className="h-5 lg:h-auto" />
                </div>
              </NavLink>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default ContactUsSocials;
