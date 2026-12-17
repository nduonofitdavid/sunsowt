import ContactForm from "./contactform.component";
import FooterMSGBTN from "./footermsgbtn.component";
import HeroFooter from "./herofooter.component";
import Reveal from "./reveal.component";
import { useLocation } from "react-router-dom";

type LinkType = "phone" | "mail" | "string";

interface FooterLinks {
  title: string;
  value: string;
  type: LinkType;
}

const footerLinks: FooterLinks[] = [
  {
    title: "General Inquiry",
    value: "sunsowt@gmail.com",
    type: "mail",
  },
  {
    title: "Partnerships",
    value: "sunsowt.partnership@gmail.com",
    type: "mail",
  },
  {
    title: "Phone",
    value: "+2349189304543",
    type: "phone",
  },
  {
    title: "Instagram, Tiktok, & X",
    value: "@sunsowt",
    type: "string",
  },
];

const Footer = () => {
  const location = useLocation();
  const showForm = location.pathname.trim() === "/contact-us";

  return (
    <footer className="bg-black text-white">
      <div
        className={`
          mx-auto grid w-full max-w-[1440px]
          grid-cols-1
          gap-14
          px-6 py-20
          sm:px-10
          lg:min-h-[650px]
          lg:grid-cols-[0.85fr_1.15fr]
          ${showForm ? "lg:items-start pt-40" : "lg:items-center"}
          lg:gap-16
          lg:px-12
          xl:px-16
          xl:gap-24
        `}
      >
        {/* LEFT SECTION */}
        <div className="flex flex-col gap-10">
          <Reveal>
            <h3
              className="
                monserat-bold
                text-[42px]
                leading-[1.05]
                sm:text-[50px]
                md:text-[60px]
              "
            >
              WORK WITH US
            </h3>
          </Reveal>

          <Reveal>
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-1">
              {footerLinks.map((link) => (
                <div key={link.title} className="flex flex-col gap-2">
                  <p className="font-bold text-xs tracking-wider">
                    {link.title.toUpperCase()}
                  </p>

                  {link.type === "mail" ? (
                    <a
                      href={`mailto:${link.value}`}
                      className="w-fit text-sm text-white/70 transition-colors hover:text-white"
                    >
                      {link.value}
                    </a>
                  ) : link.type === "phone" ? (
                    <a
                      href={`tel:${link.value}`}
                      className="w-fit text-sm text-white/70 transition-colors hover:text-white"
                    >
                      {link.value}
                    </a>
                  ) : (
                    <p className="text-sm text-white/70">{link.value}</p>
                  )}
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* RIGHT SECTION */}
        <Reveal>
          <section className="w-full">
            <div className="mb-10 flex flex-col gap-5">
              <p className="text-xs font-bold tracking-wider">LET'S TALK</p>

              <p className="max-w-[520px] text-sm leading-7 text-white/65">
                Whether you are a brand looking to activate inside Lagos
                nightlife, an artist looking to perform, or simply have
                something in mind, we want to hear from you.
              </p>
            </div>

            <div className="w-full">
              {showForm ? <ContactForm /> : <FooterMSGBTN />}
            </div>
          </section>
        </Reveal>
      </div>

      <HeroFooter showMSG={false} />
    </footer>
  );
};

export default Footer;
