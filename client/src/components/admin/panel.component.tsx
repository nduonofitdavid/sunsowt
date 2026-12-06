import type { ReactNode } from "react";
import { adminPanel } from "../../lib/admin-styles";
import Reveal from "../reveal.component";

export function Panel({
  title,
  caption,
  action,
  children,
  className = "",
}: {
  title: string;
  caption?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Reveal as="section" className={`${adminPanel} ${className}`}>
      <div className="flex items-start justify-between gap-4 px-5 py-5 sm:px-6 [&>a]:shrink-0">
        <div>
          <h2 className="font-display text-base font-medium">{title}</h2>
          {caption && (
            <p className="mt-1 text-[11px] leading-relaxed text-subtle">
              {caption}
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </Reveal>
  );
}
