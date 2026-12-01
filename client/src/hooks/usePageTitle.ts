import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { formatPageTitle } from "../lib/page-titles";

export function usePageTitle(title?: string) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (title) document.title = formatPageTitle(title);
  }, [title, pathname]);
}
