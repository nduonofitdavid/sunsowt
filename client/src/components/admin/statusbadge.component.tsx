import type { ReactNode } from "react";
import { CheckCircle2, Circle, CircleAlert, Clock3 } from "lucide-react";

const tones = {
  good: { className: "border-transparent bg-foreground text-canvas", icon: CheckCircle2 },
  warning: { className: "border-control-line bg-surface-muted text-foreground", icon: Clock3 },
  danger: { className: "border-foreground bg-surface text-foreground font-semibold", icon: CircleAlert },
  neutral: { className: "border-line bg-surface-muted text-subtle", icon: Circle },
};

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "good" | "warning" | "danger" | "neutral";
}) {
  const { className, icon: Icon } = tones[tone];
  return (
    <span
      data-status-badge
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-display text-[11px] leading-normal whitespace-nowrap ${className}`}
    >
      <Icon size={12} className="shrink-0" aria-hidden="true" />
      {children}
    </span>
  );
}
