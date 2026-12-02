import type { LucideIcon } from "lucide-react";

const themes = {
  dark: {
    surface: "border-white/10 bg-ink text-cream",
    muted: "text-white/70",
    accent: "text-primary",
  },
  orange: {
    surface: "border-line bg-surface text-foreground",
    muted: "text-subtle",
    accent: "text-deep-primary",
  },
  soft: {
    surface: "border-line bg-surface-muted text-foreground",
    muted: "text-subtle",
    accent: "text-deep-primary",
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
      className={`group relative grid overflow-hidden rounded-2xl border shadow-[0_10px_32px_-24px_rgba(0,0,0,.45)] sm:min-h-72 sm:grid-cols-2 lg:min-h-[460px] lg:rounded-3xl ${theme.surface}`}
    >
      <div className="relative overflow-hidden sm:order-2">
        <img
          src={image}
          alt={imageAlt}
          loading="lazy"
          width={1080}
          height={1080}
          className="h-40 w-full object-cover object-[center_42%] transition-transform duration-700 motion-safe:group-hover:scale-[1.03] min-[400px]:h-44 sm:absolute sm:inset-0 sm:h-full"
        />
      </div>
      <div
        data-reveal={reveal ? "" : undefined}
        className="flex min-w-0 flex-col justify-between p-5 sm:order-1 sm:p-6 lg:p-10 xl:p-12"
      >
        <div className="flex items-center justify-between gap-4">
          <p
            className={`font-display text-[10px] leading-4 font-medium tracking-[.12em] uppercase ${theme.accent}`}
          >
            {label}
          </p>
          <Icon
            size={20}
            strokeWidth={1.5}
            aria-hidden="true"
            className={theme.accent}
          />
        </div>
        <div className="mt-3 sm:py-4 lg:py-8">
          <h3 className="font-display text-xl leading-[1.2] font-semibold tracking-[-.025em] lg:max-w-sm lg:text-3xl xl:text-4xl">
            <span className="lg:hidden">{compactTitle}</span>
            <span className="hidden lg:inline">{title}</span>
          </h3>
          <p
            className={`mt-2 text-[13px] leading-[1.65] sm:max-w-md lg:mt-4 lg:max-w-sm ${theme.muted}`}
          >
            <span className="lg:hidden">{compactDescription}</span>
            <span className="hidden lg:inline">{description}</span>
          </p>
        </div>
        <p
          className={`hidden font-display text-[11px] sm:block ${theme.accent}`}
        >
          {caption}
        </p>
      </div>
    </article>
  );
};

export default StoryPanel;
