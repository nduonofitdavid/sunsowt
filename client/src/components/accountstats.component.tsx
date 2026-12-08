import { CalendarDays, CheckCircle2, Ticket, Wallet } from "lucide-react";
import { useApiResource } from "../hooks/useApiResource";
import { formatMoney, type AccountStats as Stats } from "../lib/api";
import { cardSurface } from "../lib/ui-styles";
import Reveal from "./reveal.component";
import ResourceRefresh from "./resourcerefresh.component";

export default function AccountStats() {
  const { data, loading, error, reload } = useApiResource<Stats>("/users/my-stats", { maxAge: 30_000 });
  const stats = [
    { label: "Total spent", value: data ? formatMoney(data.total_spent) : "—", caption: "Confirmed purchases", icon: Wallet },
    { label: "Events attended", value: data?.events_attended ?? "—", caption: "Checked in and lived it", icon: CheckCircle2 },
    { label: "Your tickets", value: data?.tickets_count ?? "—", caption: "Across your purchases", icon: Ticket },
    { label: "Upcoming events", value: data?.upcoming_events ?? "—", caption: "Something to look forward to", icon: CalendarDays },
  ];

  return (
    <>
      <div className="mt-5 flex items-center justify-between gap-3">
        <h2 className="font-display text-xs text-subtle">Your activity</h2>
        <ResourceRefresh loading={loading} onRefresh={reload} label="Refresh account statistics" />
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy={loading}>
        {stats.map(({ label, value, caption, icon: Icon }, index) => (
          <Reveal key={label} delay={index * 0.04} className={`${cardSurface} min-w-0 rounded-2xl p-4 sm:p-5`}>
            <dt className="flex items-center gap-2 font-display text-[11px] text-subtle"><Icon size={15} className="shrink-0 text-deep-primary" aria-hidden="true" /> {label}</dt>
            <dd className={`mt-3 break-words font-display text-xl font-semibold tracking-tight sm:text-2xl ${loading ? "animate-pulse motion-reduce:animate-none" : ""}`}>{value}</dd>
            <dd className="mt-1 text-[10px] leading-5 text-subtle">{caption}</dd>
          </Reveal>
        ))}
      </dl>
      {error && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-6 text-foreground">
          <p role="alert">Your activity couldn’t load. {error}</p>
          <button type="button" onClick={reload} className="min-h-11 font-display font-semibold underline underline-offset-4">Try again</button>
        </div>
      )}
    </>
  );
}
