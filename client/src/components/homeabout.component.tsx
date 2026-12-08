import { ArrowUpRight, AudioLines, MoveUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import allrejoycing from "../assets/images/optimized/allrejoycing.webp";
import ladydj from "../assets/images/ladydj.jpeg";
import ScrollStack from "./scrollstack.component";
import StoryPanel, { type StoryPanelProps } from "./storypanel.component";
import Reveal from "./reveal.component";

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
    image: ladydj,
    imageAlt: "A DJ in a white cap playing a Sunsowt set with guests beside the decks",
    tone: "surface",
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
    image: allrejoycing,
    imageAlt: "A crowd raising their hands on the Sunsowt dance floor",
    tone: "contrast",
  },
];

const HomeAbout = () => (
  <section className="bg-canvas" aria-labelledby="our-way-title">
    <div className="page-shell py-10 sm:py-12">
      <Reveal className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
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
      </Reveal>
      <ScrollStack>
        {stories.map((story) => (
          <StoryPanel key={story.label} {...story} />
        ))}
      </ScrollStack>
      <Reveal className="mt-8 flex justify-center lg:mt-10">
        <Link to="/about" className="button-secondary">
          Get to know Sunsowt <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </Reveal>
    </div>
  </section>
);
export default HomeAbout;
