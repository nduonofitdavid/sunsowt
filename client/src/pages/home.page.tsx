import Hero from "../components/hero.component";
import BrandStrip from "../components/brandstrip.component";
import HomeEvents from "../components/events.component";
import HomeAbout from "../components/homeabout.component";
import InTheRoom from "../components/intheroom.component";
import UpcomingEventsNew from "../components/upcomingeventsnew.component";

const Home = () => (
  <>
    <Hero />
    <BrandStrip />
    <UpcomingEventsNew />
    <HomeEvents />
    <HomeAbout />
    <InTheRoom />
  </>
);
export default Home;
