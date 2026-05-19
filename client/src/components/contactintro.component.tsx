import BlackGradient from "./blackgradient.component";

const ContactIntro = () => {
  return (
    <div className="relative bg-dark-gray text-white pt-[200px] pb-40">
      <div className=" pl-7 md:pl-20 bg-dark-gray flex flex-col gap-3">
        <p className="text-primary space-grotesk text-sm lg:text-lg">
          get in touch
        </p>
        <p className="text-3xl lg:text-5xl mt-2 text-white space-grotesk-bold">
          Let's talk
          <br />
          <span className="text-primary">We move fast.</span>
        </p>
        <div className="w-[80%] md:w-[500px] text-gray-text">
          <p className="text-justify text-sm md:text-md">
            Whether you want tickets, a partnership, press access, or just to
            say something, the form goes straight to the people who make
            decisions.
          </p>
        </div>
      </div>
      <BlackGradient />
    </div>
  );
};

export default ContactIntro;
