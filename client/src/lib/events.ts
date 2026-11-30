import { assets } from "../assets/assets";

export interface PreviousEvent {
  id: string;
  title: string;
  description: string;
  imagePath: string;
  category: "DJ nights" | "Venue parties";
  label: "Previous event" | "Event highlights";
}

// Archive content from the existing photo library, separate from future live ticket inventory.
export const previousEvents: PreviousEvent[] = [
  {
    id: "waleonly-university-tour",
    title: "WALEONLy University Tour",
    description:
      "A look back at the music, the talent, and the energy behind the decks.",
    imagePath: assets.waleTurnTable,
    category: "DJ nights",
    label: "Previous event",
  },
  {
    id: "in-the-room",
    title: "In the room",
    description:
      "Highlights from our previous DJ nights, from the opening set to the dance floor.",
    imagePath: assets.rbTwoGuys,
    category: "DJ nights",
    label: "Event highlights",
  },
  {
    id: "after-dark",
    title: "After dark",
    description:
      "The crowds, the connections, and the atmosphere from our previous events.",
    imagePath: assets.rednightdance,
    category: "Venue parties",
    label: "Event highlights",
  },
];
