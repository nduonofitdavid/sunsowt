import type { ReactNode } from "react";

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "good" | "warning" | "danger" | "neutral";
}) {
  const tones = {
    good: "bg-[#eef5e8] text-[#4b6835]",
    warning: "bg-[#fff5df] text-[#94671c]",
    danger: "bg-[#fff0ea] text-[#a44536]",
    neutral: "bg-surface-muted text-subtle",
  };
  return (
    <span
      data-status-badge
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-display text-[11px] leading-normal whitespace-nowrap ${tones[tone]}`}
    >
      <span
        className="size-1 shrink-0 rounded-full bg-current"
        aria-hidden="true"
      />
      {children}
    </span>
  );
}
