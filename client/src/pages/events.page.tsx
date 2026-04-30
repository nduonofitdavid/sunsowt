import AllEvents from "../components/allevents.component";
import EventsIntro from "../components/eventsintro.component";
import FeaturedEvent from "../components/featuredevents.component";

const Events = () => {
  return (
    <>
      <EventsIntro />
      <AllEvents />
      <FeaturedEvent />
    </>
  );
};

export default Events;
