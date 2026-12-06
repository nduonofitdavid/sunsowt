import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate, formatMoney, type AccountTransaction } from "../lib/api";
import { cardSurface } from "../lib/ui-styles";
import Reveal from "./reveal.component";

const statuses: Record<number, string> = { 1: "Pending", 2: "Unsuccessful", 3: "Paid", 4: "Refunded", 5: "Needs review" };

export default function AccountPurchases({ transactions }: { transactions: AccountTransaction[] }) {
  return (
    <ul className="space-y-4" aria-label="Purchase history">
      {transactions.map((transaction, index) => (
        <Reveal as="li" key={transaction.transaction_id} delay={Math.min(index, 3) * 0.04} className={`${cardSurface} rounded-2xl p-5 sm:p-6`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <span className={`inline-flex rounded-full border px-2.5 py-1 font-display text-[10px] font-medium ${transaction.transaction_status === 3 ? "border-foreground bg-foreground text-canvas" : "border-line bg-surface-muted text-foreground"}`}>{statuses[transaction.transaction_status] || "Unknown status"}</span>
              <h3 className="mt-3 break-words text-lg">{transaction.event_title}</h3>
              <p className="mt-2 text-xs leading-6 text-subtle">{transaction.ticket_count} × {transaction.ticket_type} · {formatDate(transaction.created_at)}</p>
            </div>
            <p className="font-display text-lg font-semibold">{formatMoney(transaction.total_price)}</p>
          </div>
          <p className="mt-4 break-all rounded-lg bg-surface-muted px-3 py-2 font-display text-[10px] leading-5 text-subtle">Reference: {transaction.transaction_reference}</p>
          {[1, 2].includes(transaction.transaction_status) && (
            <Link to={`/payment/verify?reference=${encodeURIComponent(transaction.transaction_reference)}`} className="mt-3 inline-flex min-h-11 items-center gap-2 font-display text-xs font-medium text-deep-primary">Check payment status <ArrowUpRight size={15} aria-hidden="true" /></Link>
          )}
          {transaction.transaction_status === 3 && <Link to={`/account/orders/${transaction.transaction_id}`} className="mt-3 inline-flex min-h-11 items-center gap-2 font-display text-xs font-medium text-deep-primary">Manage {transaction.ticket_count === 1 ? "ticket" : "tickets"} <ArrowUpRight size={15} aria-hidden="true" /></Link>}
          {transaction.transaction_status === 5 && (
            <Link to="/contact-us" className="mt-3 inline-flex min-h-11 items-center gap-2 font-display text-xs font-medium text-deep-primary">Contact us with this reference <ArrowUpRight size={15} aria-hidden="true" /></Link>
          )}
        </Reveal>
      ))}
    </ul>
  );
}
