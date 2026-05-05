import AboutIntro from "../components/aboutintro.component";
import AboutOurApproach from "../components/aboutourapproach.compnent";
import AboutWhatWeDo from "../components/aboutwhatwedo.component";
import PartnerWithUs from "../components/partnerwithus.component";

const About = () => {
  return (
    <div className="pt-25 md:pt-50 bg-deep-gray">
      <AboutIntro />
      <AboutOurApproach />
      <AboutWhatWeDo />
      <PartnerWithUs />
    </div>
  );
};

export default About;
