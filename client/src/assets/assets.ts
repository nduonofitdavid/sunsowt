import sunblack from "./icons/sunblack.svg"
import sunwhite from "./icons/sunwhite.svg"
import sunWhiteLarge from "./icons/heroLarge.svg"
import whatsapp from "./icons/whatsapp.svg"
import snapchat from "./icons/snap.svg"
import youtube from "./icons/youtube.svg"
import tiktok from "./icons/tiktok.svg"
import tiktokOrange from "./icons/tiktokorange.svg"
import instagram from "./icons/instagram.svg"
import x from "./icons/x.svg"
import sunWhiteScale from "./icons/sunscale1.svg"

import type { EventCardPayload} from "../types/interface"

// images
import heroBgPath from "./images/hero1.jpg"
import micNController from "./images/micncontroller.jpeg"
import rbTwoGuys from "./images/rb2guys.jpeg"
import rbTwoGuysFar from "./images/rb2guysfar.jpeg"
import waleTurnTable from "./images/waleturntable.jpeg"


export const assets = {
    sunblack,
    sunwhite,
    sunWhiteLarge,
    sunWhiteScale,
    whatsapp,
    snapchat,
    youtube,
    tiktok,
    tiktokOrange,
    instagram,
    x,
    heroBgPath,
    waleTurnTable
}

export const dummyEventData: EventCardPayload[] = [
    {
        id: 1,
        imagePath: rbTwoGuys,
        title: "Ventricle",
        description: "Lorem Ipsum is simply dummy text of the Lorem Ipsum is simply dummy text of the ",
        location: "craven cottage",
        date: "2026-04-27T21:04:16.410Z",
        endDate: "2026-05-27T05:04:16.410Z",
        minPrice: 50000,
        maxPrice: 150000
    },
    {
        id: 2,
        imagePath: micNController,
        title: "Ventricle",
        description: "Lorem Ipsum is simply dummy text of the Lorem Ipsum is simply dummy text of the ",
        location: "craven cottage",
        date: "2026-04-27T21:04:16.410Z",
        endDate: "2026-05-27T05:04:16.410Z",
        minPrice: 50000,
        maxPrice: 150000
    },
    {
        id: 3,
        imagePath: rbTwoGuysFar,
        title: "Ventricle",
        description: "Lorem Ipsum is simply dummy text of the Lorem Ipsum is simply dummy text of the ",
        location: "craven cottage",
        date: "2026-04-27T21:04:16.410Z",
        endDate: "2026-05-27T05:04:16.410Z",
        minPrice: 50000,
        maxPrice: 150000
    },
]