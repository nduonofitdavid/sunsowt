import { ArrowUpRight, Check, MoveUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { assets, partnershipTiers } from "../assets/assets";

const Collaborate = () => (
  <>
    <section className="page-shell section-space">
      <p className="eyebrow mb-6">Planning & partnerships</p>
      <div className="grid gap-8 lg:grid-cols-[1.25fr_.75fr] lg:items-end lg:gap-16">
        <h1 className="display-heading">
          Your event.
          <br />
          <span className="text-deep-primary">Brought to life.</span>
        </h1>
        <div>
          <p className="muted max-w-md text-sm">
            Your vision, with the Sunsowt energy. We plan and host events for
            individuals and brands, and welcome partners to create new nights
            with us.
          </p>
          <Link
            to="/contact-us?enquiry=planning"
            className="button-primary mt-7"
          >
            Plan an event <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-[1.4fr_.6fr]">
        <img
          src={assets.rbTwoGuys}
          alt="Artists at the decks during a music event"
          width={853}
          height={1280}
          className="h-80 w-full rounded-3xl object-cover object-[center_40%] sm:h-[460px]"
        />
        <div className="flex flex-col justify-between rounded-3xl bg-primary text-ink p-7 sm:p-9">
          <MoveUpRight size={40} strokeWidth={1.25} aria-hidden="true" />
          <p className="mt-10 font-display text-2xl leading-[1.15] tracking-tight lg:text-3xl">
            Be part of
            <br />
            the feeling.
          </p>
          <p className="mt-6 text-sm leading-7 text-ink/75">
            Your idea, our planning and hosting. Together, we shape an event
            with its own sound, style, and atmosphere.
          </p>
        </div>
      </div>
    </section>
    <section className="border-t border-foreground/10">
      <div className="page-shell section-space">
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="eyebrow mb-4">Find your fit</p>
            <h2 className="section-heading">
              Good things happen
              <br />
              when we get together.
            </h2>
          </div>
          <p className="muted max-w-sm text-sm">
            Let us plan your event, create one together, or bring your brand
            into a Sunsowt night. Find the way that fits your idea.
          </p>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {partnershipTiers.map((tier, index) => (
            <article
              key={tier.id}
              className={`flex flex-col rounded-3xl border p-7 sm:p-9 ${index === 1 ? "border-ink bg-ink text-cream" : "border-foreground/10 bg-surface/70"}`}
            >
              <div className="mb-10">
                <span
                  className={`font-display text-[10px] tracking-[.16em] uppercase ${index === 1 ? "text-primary" : "text-deep-primary"}`}
                >
                  {tier.type}
                </span>
              </div>
              <h3 className="text-xl tracking-tight">{tier.title}</h3>
              <p
                className={`mt-4 min-h-20 text-sm leading-7 ${index === 1 ? "text-white/65" : "text-foreground/60"}`}
              >
                {tier.description}
              </p>
              <ul className="mt-7 mb-10 space-y-4">
                {tier.featurelist.map((feature) => (
                  <li key={feature} className="flex gap-3 text-xs leading-6">
                    <Check
                      size={16}
                      className={`mt-1 shrink-0 ${index === 1 ? "text-primary" : "text-deep-primary"}`}
                      aria-hidden="true"
                    />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                to={`/contact-us?enquiry=${tier.type === "custom" ? "planning" : "partnership"}&format=${encodeURIComponent(tier.title)}`}
                className={`mt-auto ${index === 1 ? "button-primary" : "button-secondary"}`}
              >
                Talk about{" "}
                {tier.type === "custom"
                  ? "your idea"
                  : tier.type === "sponsor"
                    ? "sponsorship"
                    : "co-hosting"}{" "}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
    <section className="bg-surface-muted">
      <div className="page-shell section-space grid gap-8 md:grid-cols-2 md:items-center">
        <h2 className="section-heading">
          Have something
          <br />
          else in mind?
        </h2>
        <div>
          <p className="muted max-w-md text-sm">
            Whether it’s your own event, a creative collaboration, or a brand
            partnership, bring us the idea. We’ll shape the details together.
          </p>
          <Link
            to="/contact-us?enquiry=partnership"
            className="button-secondary mt-7"
          >
            Start a conversation <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  </>
);
export default Collaborate;
