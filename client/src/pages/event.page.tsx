import { useEffect, useState } from "react";
import BlurCircle from "../components/blurcircle.component";
import SingleEventIntro from "../components/singleeventintro.component";
import type { EventCardPayload } from "../types/interface";
import { featuredEventS } from "../assets/assets";
import LoadingCircle from "../components/loadingcircle.component";
import BuyTicket from "../components/buyticket.component";

const Event = () => {
    const [event, setEvent] = useState<EventCardPayload | null>(null);
    const getEvent = () => {
        setEvent(featuredEventS);
    }

    useEffect(() => {
        getEvent();
    }, []);

    return <div className="bg-dark-gray h-full pt-20 md:pt-40">
        <BlurCircle />
        {
            event ? (
                <>
                <SingleEventIntro event={event} />
                <BuyTicket event={event} />
                
                </>
            ) : <LoadingCircle />
        }
    </div>
}

export default Event;