import {
  ArrowUpRight,
  AudioLines,
  CalendarDays,
  Handshake,
  MessageCircle,
} from "lucide-react";
import ContactForm from "../components/contactform.component";
import { assets } from "../assets/assets";

const Contact = () => (
  <>
    <section className="page-shell section-space pb-12">
      <p className="eyebrow mb-6">Get in touch</p>
      <h1 className="display-heading">
        Good things start
        <br />
        with <span className="text-deep-primary">a conversation.</span>
      </h1>
      <p className="muted mt-6 max-w-lg text-sm">
        Coming to one of our events, planning your own, or looking to partner
        with us? Tell us what you have in mind and let’s bring it to life.
      </p>
    </section>
    <section
      className="page-shell grid gap-8 pb-20 lg:grid-cols-[.8fr_1.2fr] lg:gap-12 lg:pb-28"
      aria-label="Contact Sunsowt"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <figure className="relative overflow-hidden rounded-3xl bg-ink">
          <img
            src={assets.london}
            alt="A performer at the microphone during an event"
            width={853}
            height={1280}
            className="h-72 w-full object-cover object-[center_30%] sm:h-96"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent" />
          <figcaption className="absolute bottom-7 left-7 font-display text-2xl leading-tight tracking-tight text-white">
            Let’s make
            <br />
            some noise.
          </figcaption>
        </figure>
        <div className="rounded-3xl border border-line p-6 sm:p-8">
          <p className="eyebrow mb-5">Find your people</p>
          <div className="space-y-5">
            {[
              {
                icon: AudioLines,
                title: "Events & tickets",
                text: "Club nights, party dates, and tickets to our events.",
              },
              {
                icon: CalendarDays,
                title: "Event planning & hosting",
                text: "Your event, planned and hosted with us. For individuals and brands.",
              },
              {
                icon: Handshake,
                title: "Partnerships & sponsorships",
                text: "Co-hosted events, brand collaborations, and a place in our own events.",
              },
              {
                icon: MessageCircle,
                title: "Press & everything else",
                text: "Stories, questions, and a simple hello.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4">
                <Icon
                  size={20}
                  strokeWidth={1.5}
                  className="mt-1 shrink-0 text-deep-primary"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-display text-sm font-medium">{title}</h2>
                  <p className="muted mt-1 text-xs">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <a
          href="https://www.instagram.com/sunsowt/"
          target="_blank"
          rel="noreferrer"
          className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-surface-muted px-6 py-4 font-display text-sm text-foreground hover:bg-surface"
        >
          <span>
            Follow the energy <span className="text-subtle">@sunsowt</span>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
      <div className="min-w-0">
        <ContactForm />
      </div>
    </section>
  </>
);
export default Contact;
