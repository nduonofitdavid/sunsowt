import Hero from "../components/hero.component";
import HomeAbout from "../components/homeabout.component";
import InTheRoom from "../components/intheroom.component";
import UpcomingEvents from "../components/upcomingevents.component";

const Home = () => {
  return (
    <>
      <Hero />
      <UpcomingEvents />
      <HomeAbout />
      <InTheRoom />
    </>
  );
};

export default Home;
