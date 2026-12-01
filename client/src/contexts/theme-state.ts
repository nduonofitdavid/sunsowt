import { createContext } from "react";
import type { ThemePreference } from "../lib/theme";

export const ThemeContext = createContext<{
  preference: ThemePreference;
  resolved: "light" | "dark";
  setPreference: (preference: ThemePreference) => void;
} | null>(null);
