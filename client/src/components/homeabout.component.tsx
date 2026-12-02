import { ArrowUpRight, AudioLines, MoveUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { assets } from "../assets/assets";
import ScrollStack from "./scrollstack.component";
import StoryPanel, { type StoryPanelProps } from "./storypanel.component";

const stories: StoryPanelProps[] = [
  {
    label: "The sound",
    title: "The right sound. The whole room.",
    description:
      "The DJs, the sound, the lights. We plan our parties around the energy in the room, from the first set to the final track.",
    compactTitle: "Made to move.",
    compactDescription:
      "The DJs, the sound, and the tracks that keep the dance floor moving.",
    caption: "Good music brings us together.",
    icon: AudioLines,
    image: assets.clearturntablenmic,
    imageAlt: "DJs sharing the decks under warm red light at a Sunsowt night",
    tone: "dark",
  },
  {
    label: "The people",
    title: "Come for the music. Stay for your people.",
    description:
      "A familiar face in a new crowd. A shared favourite song. We create the space for the kind of connection you can’t plan.",
    compactTitle: "Your kind of crowd.",
    compactDescription:
      "A shared favourite song. New faces that feel like your people.",
    caption: "A community, one night at a time.",
    icon: MoveUpRight,
    image: assets.allrejoycing,
    imageAlt: "A crowd raising their hands on the Sunsowt dance floor",
    tone: "orange",
  },
];

const HomeAbout = () => (
  <section className="page-shell section-space" aria-labelledby="our-way-title">
    <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <p className="eyebrow mb-3">The Sunsowt way</p>
        <h2 id="our-way-title" className="section-heading">
          It starts with a feeling.
        </h2>
      </div>
      <p className="muted max-w-sm text-[13px]">
        From our own events to the ones we plan with you, music, people, and
        atmosphere are at the heart of what we do.
      </p>
    </div>
    <ScrollStack>
      {stories.map((story) => (
        <StoryPanel key={story.label} {...story} />
      ))}
    </ScrollStack>
    <div className="mt-8 flex justify-center lg:mt-10">
      <Link to="/about" className="button-secondary">
        Get to know Sunsowt <ArrowUpRight size={17} aria-hidden="true" />
      </Link>
    </div>
  </section>
);
export default HomeAbout;
