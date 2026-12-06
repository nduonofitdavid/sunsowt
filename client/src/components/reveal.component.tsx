import type { HTMLAttributes, ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";

type RevealProps = Pick<HTMLAttributes<HTMLElement>, "className" | "id" | "aria-label" | "aria-labelledby"> & {
  children: ReactNode;
  as?: "div" | "section" | "article" | "header" | "figure" | "li";
  delay?: number;
  immediate?: boolean;
};

const visible = { opacity: 1, y: 0 };
const viewport = { once: true, amount: "some", margin: "0px 0px -24px 0px" } as const;

export default function Reveal({ as = "div", children, delay = 0, immediate = false, ...props }: RevealProps) {
  const reducedMotion = useReducedMotion();
  const Component = m[as];
  return (
    <Component
      {...props}
      data-motion-reveal
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      animate={immediate || reducedMotion ? visible : undefined}
      whileInView={immediate || reducedMotion ? undefined : visible}
      viewport={viewport}
      transition={{ duration: reducedMotion ? 0 : 0.5, delay: reducedMotion ? 0 : Math.min(0.2, Math.max(0, delay)) }}
    >
      {children}
    </Component>
  );
}
