import sunWhiteScale from "./icons/sunscale1.svg";
import waleTurnTable from "./images/waleturntable.jpeg";
import rbTwoGuys from "./images/rb2guys.jpeg";
import london from "./images/london.jpeg";
import redCap from "./images/redcap.jpeg";
import blackRedCap from "./images/blackredcap.jpeg";
import crazyGlasses from "./images/crazyglasses.jpeg";
import djxspecs from "./images/djxspecs.jpeg";
import ladydj from "./images/ladydj.jpeg";
import rednightdance from "./images/rednightdance.jpeg";
import sunNewWhite from "./icons/sunnewW.svg"
import sunNewBlack from "./icons/sunnewB.svg"

export const assets = {
  sunWhiteScale,
  sunNewWhite,
  sunNewBlack,
  waleTurnTable,
  rbTwoGuys,
  london,
  redCap,
  blackRedCap,
  crazyGlasses,
  djxspecs,
  ladydj,
  rednightdance,
};

interface PartnershipTier {
  id: number;
  type: "sponsor" | "co-host" | "custom";
  title: string;
  description: string;
  featurelist: string[];
}

export const partnershipTiers: PartnershipTier[] = [
  {
    id: 0,
    type: "sponsor",
    title: "Brand Visibility",
    description:
      "Logo placement, social features, and on-ground presence at our parties and club nights.",
    featurelist: [
      "Event logo placement",
      "Social media features",
      "On-ground banners & sampling",
    ],
  },
  {
    id: 1,
    type: "co-host",
    title: "Co-Producer",
    description:
      "Create an event together, combining your vision with our planning, hosting, and creative direction.",
    featurelist: [
      "Shared event concept",
      "Collaborative creative direction",
      "Joint planning & hosting",
    ],
  },
  {
    id: 2,
    type: "custom",
    title: "Planning & Hosting",
    description:
      "Event planning and hosting for individuals and brands, from the first idea to the final set.",
    featurelist: [
      "An event shaped around your vision",
      "Creative direction & planning",
      "Coordination & hosting",
    ],
  },
];
