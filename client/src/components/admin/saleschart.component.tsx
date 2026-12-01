import { Wallet } from "lucide-react";
import type { AdminOverview } from "../../lib/admin-api";
import { formatDate, formatMoney } from "../../lib/api";

export default function SalesChart({
  transactions,
}: {
  transactions: AdminOverview["recent_transactions"];
}) {
  const paid = transactions
    .filter((transaction) => transaction.status === 3)
    .slice()
    .reverse();
  const maximum = Math.max(
    ...paid.map((transaction) => transaction.total_price),
    1,
  );

  if (!paid.length) {
    return (
      <div className="flex min-h-55 flex-col items-center justify-center gap-4 p-6 text-center text-subtle">
        <Wallet size={28} aria-hidden="true" />
        <p className="max-w-62.5 text-[11px]">
          Paid orders will appear here as guests book their tickets.
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex h-56 gap-4 px-4.5 pb-6 sm:h-60 sm:px-6"
      role="img"
      aria-label={`Latest paid orders: ${paid.map((transaction) => `${formatDate(transaction.created_at)}, ${formatMoney(transaction.total_price)}`).join("; ")}`}
    >
      <div
        className="flex min-w-11 shrink-0 flex-col justify-between pb-6 font-display text-[9px] text-subtle"
        aria-hidden="true"
      >
        <span>{formatMoney(maximum)}</span>
        <span>{formatMoney(maximum / 2)}</span>
        <span>₦0</span>
      </div>
      <div
        className="flex min-w-0 flex-1 items-end justify-around gap-2 border-b border-line pt-1.5 sm:gap-3"
        aria-hidden="true"
      >
        {paid.map((transaction, index) => (
          <div
            className="flex h-full min-w-0 max-w-15 flex-1 flex-col items-center justify-end gap-2"
            key={transaction.id}
          >
            <div className="flex w-full max-w-9.25 flex-1 items-end">
              <span
                className={`block min-h-1.25 w-full rounded-t-[5px] bg-linear-to-b ${index % 2 ? "from-[#77825c] to-[#bdc6a5]" : "from-[#f78b46] to-[#eac6a3]"}`}
                style={{
                  height: `${Math.max(3, (transaction.total_price / maximum) * 100)}%`,
                }}
                title={`${formatMoney(transaction.total_price)} · ${transaction.event_title}`}
              />
            </div>
            <small className="font-display text-[8px] whitespace-nowrap text-subtle sm:text-[9px]">
              {new Intl.DateTimeFormat("en-NG", {
                month: "short",
                day: "numeric",
              }).format(new Date(transaction.created_at))}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}
