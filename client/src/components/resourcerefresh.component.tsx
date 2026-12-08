import { RefreshCw } from "lucide-react";

export default function ResourceRefresh({ loading, onRefresh, label }: { loading: boolean; onRefresh: () => void; label: string }) {
  return (
    <button type="button" onClick={onRefresh} disabled={loading} aria-label={label} title={label} className="inline-flex min-h-11 shrink-0 items-center gap-2 font-display text-xs text-subtle hover:text-foreground disabled:cursor-wait disabled:opacity-50">
      <RefreshCw size={14} aria-hidden="true" className={loading ? "motion-safe:animate-spin" : ""} />
      {loading ? "Refreshing…" : "Refresh"}
    </button>
  );
}
