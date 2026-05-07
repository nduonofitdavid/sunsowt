import AboutIntro from "../components/aboutintro.component";
import AboutOurApproach from "../components/aboutourapproach.compnent";
import AboutWhatWeDo from "../components/aboutwhatwedo.component";
import PartnerWithUs from "../components/partnerwithus.component";

const About = () => {
  return (
    <div className="pt-25 md:pt-50 bg-dark-gray">
      <AboutIntro />
      <AboutOurApproach />
      <AboutWhatWeDo />
      <PartnerWithUs question="Want to be part of what we build?" path="/collaborate" btnMessage="PARTNER WITH US" />
    </div>
  );
};

export default About;
