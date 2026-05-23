import sunblack from "./icons/sunblack.svg";
import sunwhite from "./icons/sunwhite.svg";
import sunWhiteLarge from "./icons/heroLarge.svg";
import whatsapp from "./icons/whatsapp.svg";
import snapchat from "./icons/snap.svg";
import youtube from "./icons/youtube.svg";
import tiktok from "./icons/tiktok.svg";
import tiktokOrange from "./icons/tiktokorange.svg";
import instagramOrange from "./icons/instaorange.svg";
import whatsappOrange from "./icons/whatsapporange.svg";
import instagram from "./icons/instagram.svg";
import x from "./icons/x.svg";
import sunWhiteScale from "./icons/sunscale1.svg";

import type { EventCardPayload, PartnershipCard } from "../types/interface";

// images
import heroBgPath from "./images/hero1.jpg";
import micNController from "./images/micncontroller.jpeg";
import rbTwoGuys from "./images/rb2guys.jpeg";
import rbTwoGuysFar from "./images/rb2guysfar.jpeg";
import waleTurnTable from "./images/waleturntable.jpeg";
import london from "./images/london.jpeg";
import redCap from "./images/redcap.jpeg";
import glassesG from "./images/djxspecs.jpeg";
import blackRedCap from "./images/blackredcap.jpeg";
import crazyGlasses from "./images/crazyglasses.jpeg";
import djxspecs from "./images/djxspecs.jpeg";
import ladydj from "./images/ladydj.jpeg";
import rednightdance from "./images/rednightdance.jpeg";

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
  waleTurnTable,
  rbTwoGuys,
  london,
  redCap,
  glassesG,
  blackRedCap,
  crazyGlasses,
  djxspecs,
  ladydj,
  rednightdance,
};

interface footerSocialT {
  name: string;
  link: string;
  icon: any;
}

interface contactSocialsT {
  name: string;
  link: string;
  icon: any;
  handle: string;
  action: string;
}

export const footerSocials: footerSocialT[] = [
  {
    name: "instagram",
    link: "https://www.instagram.com",
    icon: instagram,
  },
  {
    name: "whatsapp",
    link: "https://www.whatsapp.com",
    icon: whatsapp,
  },
  {
    name: "snapchat",
    link: "https://www.snapchat.com",
    icon: snapchat,
  },
  {
    name: "youtube",
    link: "https://www.youtube.com",
    icon: youtube,
  },
  {
    name: "x",
    link: "https://www.x.com",
    icon: x,
  },
];

export const contactSocials: contactSocialsT[] = [
  {
    name: "instagram",
    link: "https://www.instagram.com",
    icon: instagramOrange,
    handle: "@sunsowt",
    action: "Follow",
  },
  {
    name: "tiktok",
    link: "https://www.tiktok.com",
    icon: tiktokOrange,
    handle: "@sunsowt",
    action: "Follow",
  },
  {
    name: "whatsapp",
    link: "https://www.whatsapp.com",
    icon: whatsappOrange,
    handle: "business line",
    action: "Chat",
  },
];

// "regular" | "vip" | "backstage" | "vvip" | "backstage meet & greet";

// [50000, 70000, 90000, 100000, 150000]

export const dummyEventData: EventCardPayload[] = [
  {
    id: "watermelon-sugar",
    imagePath: rbTwoGuys,
    title: "Ventricle",
    description:
      "Lorem Ipsum is simply dummy text of the Lorem Ipsum is simply dummy text of the ",
    location: "craven cottage",
    date: "2026-04-27T21:04:16.410Z",
    endDate: "2026-05-27T05:04:16.410Z",
    prices: {
      regular: 50000,
      vip: 70000,
      backstage: 90000,
      vvip: 100000,
      backstageMTG: 150000,
    },
  },
  {
    id: "watermelon-sugar",
    imagePath: micNController,
    title: "Ventricle",
    description:
      "Lorem Ipsum is simply dummy text of the Lorem Ipsum is simply dummy text of the ",
    location: "craven cottage",
    date: "2026-04-27T21:04:16.410Z",
    endDate: "2026-05-27T05:04:16.410Z",
    prices: {
      regular: 50000,
      vip: 70000,
      backstage: 90000,
      vvip: 100000,
      backstageMTG: 150000,
    },
  },
  {
    id: "watermelon-sugar",
    imagePath: rbTwoGuysFar,
    title: "Ventricle",
    description:
      "Lorem Ipsum is simply dummy text of the Lorem Ipsum is simply dummy text of the ",
    location: "craven cottage",
    date: "2026-04-27T21:04:16.410Z",
    endDate: "2026-05-27T05:04:16.410Z",
    prices: {
      regular: 50000,
      vip: 70000,
      backstage: 90000,
      vvip: 100000,
      backstageMTG: 150000,
    },
  },
];

export const featuredEventS: EventCardPayload = {
  id: "watermelon-sugar",
  imagePath: waleTurnTable,
  title: "WALEONLy University Tour",
  description:
    "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the ien an unknown printer took a galley of type and scrambled it to make a type specimen book. It typesetting, remaining essentially unchanged.",
  location: "craven cottage",
  date: "2026-04-27T21:04:16.410Z",
  endDate: "2026-05-27T05:04:16.410Z",
  prices: {
    regular: 50000,
    vip: 70000,
    backstage: 90000,
    vvip: 100000,
    backstageMTG: 150000,
  },
};

export interface eventProp {
  event: EventCardPayload;
}

export const partnershipTiers: PartnershipCard[] = [
  {
    id: 0,
    type: "sponsor",
    title: "Brand Visibility",
    description:
      "Logo placement, social features, and on-ground presence at our events.",
    featurelist: [
      "Event logo placement",
      "Social media features",
      "On-ground banner/sampling",
    ],
  },
  {
    id: 1,
    type: "co-host",
    title: "Co-Producer",
    description:
      "Your brand is woven into the event concept, creative, and execution from the start.",
    featurelist: [
      "Creative integration",
      "Shared event naming rights",
      "Dedicated activation zone",
      "Full content package",
    ],
  },
  {
    id: 2,
    type: "custom",
    title: "Bespoke Event",
    description:
      "We produce an event entirely for your brand concept, execution, and delivery.",
    featurelist: [
      "Full brand ownership",
      "Custom concept development",
      "End-to-end production",
    ],
  },
];
