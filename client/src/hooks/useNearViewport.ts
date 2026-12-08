import { useRef } from "react";
import { useInView } from "motion/react";

export function useNearViewport() {
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "400px" });
  return { ref, near };
}
