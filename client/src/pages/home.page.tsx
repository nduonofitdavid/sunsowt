import Hero from "../components/hero.component";
import BrandStrip from "../components/brandstrip.component";
import HomeEvents from "../components/events.component";
import HomeAbout from "../components/homeabout.component";
import UpcomingEventsNew from "../components/upcomingeventsnew.component";
import BriefAbout from "../components/briefhomeabout.component";
import BrandsWorkedWith from "../components/brandsworkedwith.component";
import OurPhilosophy from "../components/ourphilosophy.component";

const Home = () => (
  <>
    <Hero />
    <BrandStrip />
    <UpcomingEventsNew />
    <BriefAbout />
    <HomeEvents />
    <HomeAbout />
    <BrandsWorkedWith />
    <OurPhilosophy />
  </>
);
export default Home;
