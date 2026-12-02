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
import sunNewWhite from "./icons/sunnewW.svg";
import sunNewBlack from "./icons/sunnewB.svg";
import allrejoycing from "./images/optimized/allrejoycing.webp";
import clearerturntable from "./images/optimized/clearerturntable.webp";
import clearturntablenmic from "./images/optimized/clearturntablenmic.webp";
import rbTwoGuysFar from "./images/rb2guysfar.jpeg";
import lookFromBehindGirl from "./images/optimized/lookfrombehindgirl.webp";
import water3 from "./images/water (3).png";
import ladyInBlackVideoing from "./images/optimized/ladyinblackvideoing.webp";
import water3RemoveBg from "./images/water__3_-removebg-preview.png";
import heroWide from "./images/hero-wide.webp";
import ikpeRaisingHand from "./images/optimized/ikperaisinghand.webp";
import twoLadiesSide from "./images/optimized/twoladiesside.webp";
import ikpeDancing from "./images/optimized/ikpedancing.webp";
import blueLadies from "./images/blueladies.jpeg";
import darkGuyBack from "./images/optimized/darkguyback.webp";
import aroundTable from "./images/aroundtable.jpeg";
import waleMask from "./images/walemask.jpeg";
import controllerFar from "./images/controlerfar.jpeg";
import hero1 from "./images/hero1.jpg";
import waleTurnTableXRed from "./images/optimized/waleturntableXred.webp";
import waterRemoveBg from "./images/water-removebg-preview.png";
import ladyBackAndCap from "./images/optimized/ladybackncap.webp";
import waleDark1 from "./images/waledark1.jpeg";
import micAndController from "./images/micncontroller.jpeg";
import water from "./images/water.png";
import heroMobile from "./images/hero-mobile.webp";
import london2 from "./images/london2.jpeg";
import redCap2 from "./images/redcap2.jpeg";
import ladyRaisingHandsInBack from "./images/optimized/ladyraisinghandsinback.webp";
import waleXMofe from "./images/walexmofe.jpeg";
import homeBG2 from "./images/optimized/homebg2-wide.webp";
import homeBG2Mobile from "./images/optimized/homebg2-mobile.webp";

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
  allrejoycing,
  clearerturntable,
  clearturntablenmic,
  rbTwoGuysFar,
  lookFromBehindGirl,
  water3,
  ladyInBlackVideoing,
  water3RemoveBg,
  heroWide,
  ikpeRaisingHand,
  twoLadiesSide,
  ikpeDancing,
  blueLadies,
  darkGuyBack,
  aroundTable,
  waleMask,
  controllerFar,
  hero1,
  waleTurnTableXRed,
  waterRemoveBg,
  ladyBackAndCap,
  waleDark1,
  micAndController,
  water,
  heroMobile,
  london2,
  redCap2,
  ladyRaisingHandsInBack,
  waleXMofe,
  homeBG2,
  homeBG2Mobile,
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
