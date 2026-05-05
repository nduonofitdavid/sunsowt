import AboutIntro from "../components/aboutintro.component";
import AboutOurApproach from "../components/aboutourapproach.compnent";

const About = () => {
  return (
    <div className="pt-25 md:pt-50 bg-deep-gray">
      <AboutIntro />
      <AboutOurApproach />
    </div>
  );
};

export default About;
