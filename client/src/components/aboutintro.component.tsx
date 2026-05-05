import BlackGradient from "./blackgradient.component";

const AboutIntro = () => {
  return (
    <div className="relative bg-dark-gray text-white pt-[50px] pb-40">
      <div className=" pl-7 md:pl-20 bg-dark-gray flex flex-col gap-3">
        <p className="text-primary space-grotesk text-sm lg:text-lg">
          who we are
        </p>
        <p className="text-3xl lg:text-5xl mt-2 text-white space-grotesk-bold">
          We turn moments <br />
          into <span className="text-primary">movements.</span>
        </p>
        <div className="w-[80%] md:w-[500px] text-gray-text">
          <p className="text-justify text-sm md:text-md">
            Sunsowt Entertainment is an event-driven brand built to shape
            culture. We don't fill venues, we build worlds inside them. Every
            event is a statement about what youth, energy, and music can feel
            like when everything is executed right.
          </p>
        </div>
      </div>
      <BlackGradient />
    </div>
  );
};

export default AboutIntro;
