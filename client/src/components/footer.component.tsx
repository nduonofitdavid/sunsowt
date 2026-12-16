import FooterMSGBTN from "./footermsgbtn.component";
import HeroFooter from "./herofooter.component";
import Reveal from "./reveal.component";

type linkType = "phone" | "mail" | "string";

interface FooterLinks {
  title: string;
  value: string;
  type: linkType;
}

const footerLinks: FooterLinks[] = [
  { title: "General Inquiry", value: "sunsowt@gmail.com", type: "mail" },
  {
    title: "Partnerships",
    value: "sunsowt.partnership@gmail.com",
    type: "mail",
  },
  { title: "Phone", value: "+2349189304543", type: "phone" },
  { title: "Instagram, Tiktok, & X", value: "@sunsowt", type: "string" },
];

const Footer = () => (
  <footer className="bg-black">
    <div className="flex flex-col md:flex-row gap-5 md:items-center px-7 md:px-3 pt-40 pb-3 text-white  sm:pb-5">
      <div>
        <Reveal>
          <h3 className="text-[50px] md:text-[60px] monserat-bold">
            WORK WITH US
          </h3>
        </Reveal>
        <Reveal>
          <div className="flex flex-col gap-5">
            {footerLinks.map((link, idx) => (
              <div key={idx}>
                <p className="font-bold">{link.title.toUpperCase()}</p>
                {link.type === "mail" ? (
                  <a href={`mailto:${link.value}`}>{link.value}</a>
                ) : (
                  <p>{link.value}</p>
                )}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
      <Reveal>
        <div className="flex flex-col gap-10 mt-10 w-[50%]">
          <p className="font-bold">LET'S TALK</p>
          <p className="w-[90%]">
            Whether you are a brand looking to activate inside Lagos nightlife,
            an artist looking to perform, we want to hear from you.
          </p>
          <FooterMSGBTN />
        </div>
      </Reveal>
    </div>
    <HeroFooter showMSG={false} />
  </footer>
);
export default Footer;
