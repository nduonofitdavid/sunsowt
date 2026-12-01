import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ThemeContext } from "./theme-state";
import { applyTheme, readThemePreference, systemTheme, themeStorageKey } from "../lib/theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readThemePreference);
  const [system, setSystem] = useState(systemTheme);
  const resolved = preference === "system" ? system : preference;

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const changed = () => setSystem(query.matches ? "dark" : "light");
    const stored = (event: StorageEvent) => {
      if (event.key === themeStorageKey || event.key === null) setPreference(readThemePreference());
    };
    query.addEventListener("change", changed);
    window.addEventListener("storage", stored);
    return () => {
      query.removeEventListener("change", changed);
      window.removeEventListener("storage", stored);
    };
  }, []);

  useEffect(() => {
    applyTheme(resolved);
    try {
      if (preference === "system") localStorage.removeItem(themeStorageKey);
      else localStorage.setItem(themeStorageKey, preference);
    } catch { /* Keep the selected theme for this visit when storage is blocked. */ }
  }, [preference, resolved]);

  return <ThemeContext.Provider value={{ preference, resolved, setPreference }}>{children}</ThemeContext.Provider>;
}
