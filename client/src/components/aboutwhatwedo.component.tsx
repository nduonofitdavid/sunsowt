import { motion } from "motion/react";
import BlurCircle from "./blurcircle.component";
import { Clock5, House, Monitor, Music, Users, Zap } from "lucide-react";

const AboutWhatWeDo = () => {

  const whatWeDo = [
    {
      icon: Music,
      title: "DJs and Nights",
      description:
        "Curated sets, selected talent, rooms that move. From intimate sessions to large-format stages.",
    },
    {
      icon: House,
      title: "Rooftop & Venue Parties",
      description:
        "Elevated settings, controlled atmosphere. The crowd makes the night, we just set the stage.",
    },
    {
      icon: Zap,
      title: "Large-Scale Activations",
      description:
        "Brand-led, culture-focused events that bring hundreds together around a shared energy.",
    },
    {
      icon: Clock5,
      title: "Private & Members Events",
      description:
        "Invitation only. Smaller, more intentional. These are the nights people don't post about, but never forget.",
    },
    {
      icon: Users,
      title: "Community Activations",
      description:
        "Free-entry events built to grow the community. Organic, cultural, loud in all the right ways.",
    },
    {
      icon: Monitor,
      title: "Brand Experiences",
      description:
        "We produce custom events for brands who want to reach youth culture, not just advertise at it.",
    },
  ];

  const howWeDoIt = [
    {
      count: "01",
      title: "Sound",
      writeup: "We don't just book a DJ. We engineer a sonic experience from the opening record to the last drop."
    },
    {
      count: "02",
      title: "Crowd",
      writeup: "The right audience changes everything. We build communities, not just guest lists."
    },
    {
      count: "05",
      title: "Crowd",
      writeup: "The right audience changes everything. We build communities, not just guest lists."
    },
    {
      count: "04",
      title: "Crowd",
      writeup: "The right audience changes everything. We build communities, not just guest lists."
    },
  ]

  return (
    <div className="text-white space-grotesk bg-black">
      <div className="px-5 py-10 sm:px-9 md:px-20 pt-16 sm:pt-24 md:pt-32 lg:pt-40 relative">
        <BlurCircle className="left-0" />
        <p className="font-bold text-base sm:text-lg space-grotesk-bold">what we do</p>
        <motion.div
          initial={{ width: "0px" }}
          animate={{ width: "100px" }}
          transition={{ duration: 3, ease: "easeInOut" }}
          className="border-primary border-2"
        />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 2, ease: "easeInOut" }}
        className="flex items-center justify-center py-10"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5 xl:grid-cols-3">
          {whatWeDo.map((service, index) => (
            <div key={index} className="z-60 h-[200px] w-[310px] md:w-[380px] space-grotesk bg-deep-gray rounded border border-primary">
              <div className="flex flex-col gap-2 p-7">
                <div className="flex items-center h-[46px] w-[46px] rounded justify-center bg-primary/50">
                  <service.icon className="text-primary" />
                </div>
                <p className="space-grotesk">{service.title}</p>
                <p className="text-gray-text text-sm">{service.description}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 2, ease: "easeInOut" }}
        className="flex items-center justify-center mt-30 pt-10 pb-30 "
      >
        <div className="z-60 grid grid-cols-1 md:grid-cols-2 bg-deep-gray w-[85%] xl:w-[65%] p-10 place-items-center justify-items-center">
          {howWeDoIt.map((service, index) => (
            <div key={index} className="">
              <div className="flex flex-col gap-2 p-7">
                <div>
                  <p className="space-grotesk text-primary text-lg">{service.count}</p>
                  <p className="space-grotesk">{service.title}</p>
                  <motion.div
                    initial={{ width: "0px" }}
                    animate={{ width: "60px" }}
                    transition={{ duration: 3, ease: "easeInOut" }}
                    className="border-primary border-2"
                  />
                </div>
                <div className="xl:w-[70%]">
                  <p className="text-gray-text text-sm">{service.writeup}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        <BlurCircle className="right-0" />
      </motion.div>
    </div>
  );
};

export default AboutWhatWeDo;
