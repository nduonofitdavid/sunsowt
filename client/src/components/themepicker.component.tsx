import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "../hooks/useTheme";

export function ThemePicker({ compact = false, inverted = false }: { compact?: boolean; inverted?: boolean }) {
  const { preference, resolved, setPreference } = useTheme();
  const Icon = resolved === "dark" ? Moon : Sun;
  const next = resolved === "dark" ? "light" : "dark";
  return (
    <div className={compact ? "inline-flex" : "flex items-center justify-between gap-3 rounded-xl bg-surface-muted px-3 text-foreground [--focus-color:var(--accent)]"}>
      {!compact && <span className="font-display text-xs">Appearance</span>}
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => setPreference(next)} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}
          className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors ${inverted ? "hover:text-primary hover:border-primary" : "hover:text-deep-primary hover:border-deep-primary"} ${compact ? "border border-current/25" : "hover:bg-surface"}`}>
          <Icon size={18} aria-hidden="true" />
        </button>
        {!compact && <button type="button" onClick={() => setPreference("system")} aria-label="Use system theme" aria-pressed={preference === "system"} title="Use system theme"
          className={`inline-flex size-10 items-center justify-center rounded-full transition-colors ${preference === "system" ? "bg-surface text-deep-primary" : "text-subtle hover:bg-surface"}`}>
          <Monitor size={16} aria-hidden="true" />
        </button>}
      </div>
    </div>
  );
}
