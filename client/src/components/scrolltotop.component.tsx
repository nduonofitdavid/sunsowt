import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { previousEvents } from "../lib/events";

const pageTitles: Record<string, string> = {
  "/": "Good nights. Great stories.",
  "/events": "Events & tickets",
  "/about": "Our story",
  "/collaborate": "Collaborate",
  "/contact-us": "Contact",
};

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  const previousPath = useRef(pathname);

  useEffect(() => {
    const event = previousEvents.find(
      (item) => pathname === `/events/${item.id}`,
    );
    const title = pageTitles[pathname] ?? event?.title ?? "Page not found";
    document.title = `${title} | Sunsowt Entertainment`;
    const frame = window.requestAnimationFrame(() => {
      const target = hash ? document.getElementById(hash.slice(1)) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      if (previousPath.current !== pathname) {
        document.getElementById("main-content")?.focus({ preventScroll: true });
      }
      previousPath.current = pathname;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, hash]);

  return null;
};
export default ScrollToTop;
