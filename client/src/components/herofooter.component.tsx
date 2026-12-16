import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import TextPlugin from "gsap/TextPlugin";

gsap.registerPlugin(TextPlugin);

interface SocialLink {
  name: string;
  link: string;
}

const socialLinks: SocialLink[] = [
  { name: "TIKTOK", link: "https://tiktok.com" },
  { name: "X", link: "https://x.com" },
  { name: "INSTAGRAM", link: "https://instagram.com/sunsowt" },
];

interface HeroFooterProp {
  showMSG: boolean;
}

const HeroFooter = ({ showMSG }: HeroFooterProp) => {
  useGSAP(() => {
    gsap.fromTo(
      ".xmater",
      {
        opacity: 0,
        y: 20,
      },
      {
        opacity: 1,
        y: 0,
        delay: 0.7,
        stagger: 0.1,
      },
    );
  }, []);

  return (
    <div>
      {showMSG && (
        <div className="monserat-heavy h-[100px] w-full flex md:px-3 justify-end mt-10">
          <div className="w-[350px] md:w-[400px] text-left text-[14px]">
            <p className="xmater">
              We bring music, nightlife, and people together.
            </p>
            <p className="xmater">
              We host our own events, and work with individuals and brands to
              plan and host theirs.
            </p>
          </div>
        </div>
      )}
      <div className="p-6 w-full flex flex-col gap-6">
        <div className="w-full border-t-gray-soft border-t-1"></div>
        <div className="text-white/75 text-[12px] w-full flex justify-center sm:justify-between">
          <p className="hidden sm:block">4 EVENTS HOSTED</p>
          <ul className="flex gap-10">
            <li>FOLLOW US</li>
            {socialLinks.map((obj) => (
              <li>
                <a href={obj.link}>{obj.name}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default HeroFooter;
