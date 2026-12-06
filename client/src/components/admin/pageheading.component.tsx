import type { ReactNode } from "react";
import Reveal from "../reveal.component";

export function PageHeading({
  eyebrow = "Workspace",
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <Reveal as="header" immediate className="mb-1 flex flex-col items-start justify-between gap-5 md:flex-row md:items-center md:gap-6">
      <div>
        <p className="mb-2 font-display text-[10px] font-medium tracking-[0.13em] text-subtle uppercase">
          {eyebrow}
        </p>
        <h1 className="font-display text-[28px] leading-tight font-semibold tracking-[-0.04em] lg:text-[32px]">
          {title}
        </h1>
        <p className="mt-2.5 max-w-lg text-xs leading-relaxed text-subtle">
          {description}
        </p>
      </div>
      {children && (
        <div className="flex w-full shrink-0 flex-wrap items-center gap-2.5 max-md:[&>button]:flex-1 md:w-auto md:justify-end">
          {children}
        </div>
      )}
    </Reveal>
  );
}
