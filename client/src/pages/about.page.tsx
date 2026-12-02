import { ArrowUpRight, AudioLines, Building2, ChevronDown, Lightbulb, Megaphone, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { assets } from "../assets/assets";
import ScrollStack from "../components/scrollstack.component";
import StoryPanel, { type StoryPanelProps } from "../components/storypanel.component";
import useScrollReveal from "../hooks/useScrollReveal";

const chapters: StoryPanelProps[] = [
  {
    label: "The sound",
    title: "It starts with the sound.",
    description:
      "Curated DJ sets and music that moves the dance floor. From the opening record to the last drop, the sound gives every party its own rhythm.",
    compactTitle: "Made to move.",
    compactDescription:
      "DJ sets that keep the dance floor moving, from first track to last.",
    caption: "Good music brings the room together.",
    icon: AudioLines,
    image: assets.waleTurnTableXRed,
    imageAlt: "A DJ raising a hand behind the decks at a Sunsowt event",
    tone: "dark",
  },
  {
    label: "The people",
    title: "Good company changes everything.",
    description:
      "The right crowd makes a familiar song feel different. We host parties around shared energy, connection, and the people who bring the dance floor to life.",
    compactTitle: "Your kind of crowd.",
    compactDescription:
      "Good music, familiar faces, and new people to share the night with.",
    caption: "A community, one night at a time.",
    icon: Users,
    image: assets.ikpeDancing,
    imageAlt: "Guests dancing together under red lights at a Sunsowt night",
    tone: "orange",
  },
  {
    label: "The atmosphere",
    title: "The details make the difference.",
    description:
      "Venue, lighting, lineup, timing. Every choice helps shape the feeling, so you can arrive, settle into the music, and be part of the night.",
    compactTitle: "Set the mood.",
    compactDescription:
      "The lights, the space, and the details that bring the night to life.",
    caption: "Every detail, in service of the feeling.",
    icon: Lightbulb,
    image: assets.ladyRaisingHandsInBack,
    imageAlt: "Guests raising their hands in a warmly lit Sunsowt venue",
    tone: "soft",
  },
];

const services = [
  {
    title: "Club nights & DJ sets",
    text: "DJs, dance floors, and music that keeps the room moving. We plan the lineup and host the night.",
    icon: AudioLines,
  },
  {
    title: "Rooftop & venue parties",
    text: "Club energy in distinctive spaces, with the music, crowd, and setting coming together after dark.",
    icon: Building2,
  },
  {
    title: "Brand parties & activations",
    text: "Parties that bring brands into nightlife through music, culture, and the energy of the crowd.",
    icon: Megaphone,
  },
  {
    title: "Event planning & hosting",
    text: "Have an event in mind? We work with individuals and brands on the concept, planning, and hosting, bringing your vision to life.",
    icon: Users,
  },
];

const About = () => {
  const revealRef = useScrollReveal();

  return (
    <div ref={revealRef}>
      <section className="page-shell section-space">
        <div data-reveal>
          <p className="eyebrow mb-6">Our story</p>
          <div className="grid gap-5 lg:grid-cols-[1.3fr_.7fr] lg:items-end lg:gap-16">
            <h1 className="display-heading">
              We bring the night
              <br />
              <span className="text-deep-primary">to life.</span>
            </h1>
            <p className="muted max-w-md text-sm">
              Sunsowt is an entertainment company bringing music, nightlife, and
              people together. We host our own events and work with individuals
              and brands to plan and host theirs.
            </p>
          </div>
        </div>
        <figure
          data-reveal
          className="gallery-tile relative mt-7 overflow-hidden rounded-2xl bg-ink sm:mt-10 lg:rounded-3xl"
        >
          <img
            src={assets.lookFromBehindGirl}
            alt="A crowd sharing the energy of a Sunsowt night"
            width={864}
            height={1080}
            className="h-56 w-full object-cover object-[center_40%] sm:h-72 md:h-[440px]"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/65 to-transparent" />
          <figcaption className="absolute right-6 bottom-6 left-6 font-display text-sm text-white sm:bottom-9 sm:left-9 sm:text-lg">
            The crowd makes the night.
            <br />
            We set the stage.
          </figcaption>
        </figure>
      </section>

      <section
        className="page-shell pb-16 sm:pb-24"
        aria-labelledby="story-chapters-title"
      >
        <div
          data-reveal
          className="mb-8 grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-20"
        >
          <div>
            <p className="eyebrow mb-4">Built from the feeling backwards</p>
            <h2 id="story-chapters-title" className="section-heading">
              Sound. People.
              <br />
              Atmosphere.
            </h2>
          </div>
          <p className="muted max-w-lg text-[13px]">
            Good music, the right crowd, and the details that make the night.
            That’s the Sunsowt way.
          </p>
        </div>
        <ScrollStack>
          {chapters.map((chapter) => (
            <StoryPanel key={chapter.label} {...chapter} reveal />
          ))}
        </ScrollStack>
        <div className="mt-10 flex justify-center">
          <Link to="/events" className="button-primary">
            Explore our events <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="bg-surface-muted" aria-labelledby="event-formats-title">
        <div className="page-shell section-space grid gap-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
          <div data-reveal>
            <Building2
              size={28}
              strokeWidth={1.5}
              className="mb-6 text-deep-primary"
              aria-hidden="true"
            />
            <p className="eyebrow mb-4">What we create</p>
            <h2 id="event-formats-title" className="section-heading">
              Our events.
              <br />
              Your ideas.
            </h2>
            <p className="muted mt-5 max-w-sm text-[13px]">
              Come to a Sunsowt night or create an event with us. We bring the
              same care and creative energy to both.
            </p>
            <Link to="/collaborate" className="button-secondary mt-7">
              Plan with us <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="space-y-3">
            {services.map(({ title, text, icon: Icon }, index) => (
              <details
                key={title}
                open={index === 0}
                className="group rounded-2xl bg-surface/65 p-5 sm:p-6"
              >
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-3">
                    <Icon
                      size={20}
                      strokeWidth={1.5}
                      className="shrink-0 text-deep-primary"
                      aria-hidden="true"
                    />
                    <span className="font-display text-sm font-medium sm:text-base">
                      {title}
                    </span>
                  </span>
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-foreground/60 transition-transform duration-300 group-open:rotate-180"
                  />
                </summary>
                <p className="muted mt-3 text-[13px] sm:pl-8">{text}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
export default About;
