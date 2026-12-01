import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { formatPageTitle, getPageTitle } from "../lib/page-titles";

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  const previousPath = useRef(pathname);

  useLayoutEffect(() => {
    document.title = formatPageTitle(getPageTitle(pathname));
  }, [pathname]);

  useEffect(() => {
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
