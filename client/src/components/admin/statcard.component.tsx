import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import Reveal from "../reveal.component";

export default function StatCard({
  icon: Icon,
  label,
  value,
  children,
  highlighted = false,
  delay = 0,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  children: ReactNode;
  highlighted?: boolean;
  delay?: number;
}) {
  return (
    <Reveal delay={delay} className="min-w-0 rounded-xl border border-line bg-surface p-4 sm:px-4.5 sm:py-5.5">
      <span
        className={`mb-3 inline-flex rounded-[10px] p-2 sm:mb-4 sm:p-2.5 ${highlighted ? "bg-primary text-ink" : "bg-surface-muted text-subtle"}`}
      >
        <Icon size={20} className="size-4.5 sm:size-5" aria-hidden="true" />
      </span>
      <p className="mb-1 text-[10px] text-subtle sm:text-[11px]">{label}</p>
      <strong className="block font-display text-[clamp(23px,2.1vw,32px)] leading-tight font-semibold tracking-[-0.04em] wrap-anywhere">
        {value}
      </strong>
      <small className="mt-2 block text-[10px] leading-relaxed text-subtle">
        {children}
      </small>
    </Reveal>
  );
}
