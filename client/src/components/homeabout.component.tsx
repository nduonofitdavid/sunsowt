import { servicesArr } from "../lib/ourservices";
import Reveal from "./reveal.component";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import ScrollTrigger from "gsap/src/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const HomeAbout = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const serviceRows = gsap.utils.toArray<HTMLElement>(".service-row");

      serviceRows.forEach((row) => {
        const texts = row.querySelectorAll(".stagger-text");

        gsap.fromTo(
          texts,
          {
            autoAlpha: 0,
            y: 20,
          },
          {
            autoAlpha: 1,
            y: 0,
            duration: 2,
            stagger: 0.2,
            ease: "power2.out",
            scrollTrigger: {
              trigger: row,
              start: "top 100%",
              once: true,
            },
          },
        );
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="bg-black">
      <Reveal delay={2}>
        <h3 className="monserat-heavy text-center pt-10">OUR SERVICES</h3>

        <div className="flex items-end justify-center w-full">
          <div className="px-5 md:px-0 pt-2 w-[450px]">
            <p>
              We shape brands with clarity and character, here's how we turn
              ideas into moments people actually feel.
            </p>
          </div>
        </div>
      </Reveal>

      <div className="mt-20 px-5">
        {servicesArr.map((service, idx) => (
          <div
            key={idx}
            className="
              service-row
              flex
              flex-col
              gap-5
              md:gap-auto
              md:flex-row
              border-t
              border-t-midnight-gray
              py-10
              items-start
              justify-between
            "
          >
            <div className="flex gap-10 md:gap-20">
              <p className="text-[30px] md:text-[50px] monserat-heavy">0{idx + 1}</p>
              <div className="stagger-text">
                <p className="text-[30px] md:text-[50px] monserat-heavy">{service.title}</p>

                <div>
                  <p className="my-5">[What it entails]</p>

                  <ul className="font-bold">
                    {service.entails.map((entail, index) => (
                      <li key={index}>{entail}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="stagger-text md:w-[400px]">
              <p>{service.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default HomeAbout;
