import type { LucideIcon } from "lucide-react";

const themes = {
  dark: {
    surface: "lg:bg-ink lg:text-cream",
    muted: "lg:text-white/65",
    accent: "lg:text-primary",
  },
  orange: {
    surface: "lg:bg-primary lg:text-ink",
    muted: "lg:text-ink/75",
    accent: "lg:text-ink",
  },
  soft: {
    surface: "lg:bg-surface-muted lg:text-foreground",
    muted: "lg:text-foreground/65",
    accent: "lg:text-deep-primary",
  },
};

export interface StoryPanelProps {
  label: string;
  title: string;
  description: string;
  compactTitle: string;
  compactDescription: string;
  caption: string;
  icon: LucideIcon;
  image: string;
  imageAlt: string;
  tone: keyof typeof themes;
  reveal?: boolean;
}

const StoryPanel = ({
  label,
  title,
  description,
  compactTitle,
  compactDescription,
  caption,
  icon: Icon,
  image,
  imageAlt,
  tone,
  reveal = false,
}: StoryPanelProps) => {
  const theme = themes[tone];

  return (
    <article
      className={`group relative grid grid-cols-[84px_minmax(0,1fr)] items-start gap-4 text-foreground sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-6 md:grid-cols-[176px_minmax(0,1fr)] lg:min-h-[500px] lg:grid-cols-2 lg:items-stretch lg:gap-0 lg:overflow-hidden lg:rounded-3xl ${theme.surface}`}
    >
      <div className="overflow-hidden rounded-xl lg:order-2 lg:rounded-none">
        <img
          src={image}
          alt={imageAlt}
          loading="lazy"
          width={1080}
          height={1080}
          className="h-32 w-full object-cover object-[center_35%] transition-transform duration-700 motion-safe:group-hover:scale-[1.03] sm:h-40 md:h-48 lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-1/2"
        />
      </div>
      <div
        data-reveal={reveal ? "" : undefined}
        className="min-w-0 py-0.5 sm:self-center lg:order-1 lg:flex lg:self-stretch lg:flex-col lg:justify-between lg:p-12"
      >
        <div className="flex items-center justify-between gap-4">
          <p
            className={`font-display text-[10px] leading-4 font-medium tracking-[.1em] text-deep-primary uppercase ${theme.accent}`}
          >
            {label}
          </p>
          <Icon
            size={24}
            strokeWidth={1.5}
            aria-hidden="true"
            className={`hidden lg:block ${theme.accent}`}
          />
        </div>
        <div className="mt-1.5 lg:mt-0 lg:py-10">
          <h3 className="font-display text-[17px] leading-[1.3] font-semibold tracking-[-.02em] sm:text-xl lg:max-w-sm lg:text-4xl lg:leading-[1.1] lg:tracking-[-.035em]">
            <span className="lg:hidden">{compactTitle}</span>
            <span className="hidden lg:inline">{title}</span>
          </h3>
          <p
            className={`mt-2 text-[13px] leading-[1.65] text-foreground/75 sm:max-w-md sm:text-sm sm:leading-6 lg:mt-4 lg:max-w-sm lg:text-[13px] ${theme.muted}`}
          >
            <span className="lg:hidden">{compactDescription}</span>
            <span className="hidden lg:inline">{description}</span>
          </p>
        </div>
        <p
          className={`hidden font-display text-[11px] lg:block ${theme.accent}`}
        >
          {caption}
        </p>
      </div>
    </article>
  );
};

export default StoryPanel;
