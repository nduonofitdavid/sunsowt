import { ArrowLeft, ArrowRight, ArrowUpRight, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import type { AccountTicket, AccountTransaction } from "../lib/api";
import { cardSurface } from "../lib/ui-styles";
import AccountPurchases from "./accountpurchases.component";
import AccountTicketCard from "./accountticketcard.component";

interface TicketPage { count: number; tickets: AccountTicket[] }
interface TransactionPage { count: number; transactions: AccountTransaction[] }
const pageSize = 12;

export default function AccountActivity({ section, page, onPageChange }: { section: "tickets" | "transactions"; page: number; onPageChange: (page: number) => void }) {
  const offset = (page - 1) * pageSize;
  const { data, loading, error, reload } = useApiResource<TicketPage | TransactionPage>(`/users/my-${section}?offset=${offset}&limit=${pageSize}`);
  const tickets = data && "tickets" in data ? data.tickets : [];
  const transactions = data && "transactions" in data ? data.transactions : [];
  const empty = data && !tickets.length && !transactions.length;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl tracking-tight">{section === "tickets" ? "My tickets" : "Purchase history"}</h2>
          <p className="mt-2 text-xs leading-6 text-subtle">{section === "tickets" ? "Your entry to the moments that matter." : "Every purchase, payment, and reference in one place."}</p>
        </div>
        <Link to="/events" className="inline-flex min-h-11 items-center gap-2 font-display text-xs font-semibold text-deep-primary">Explore events <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
      {loading && <p className={`${cardSurface} rounded-2xl p-7 text-sm text-subtle`} role="status">Loading your {section === "tickets" ? "tickets" : "purchases"}…</p>}
      {error && (
        <div className={`${cardSurface} rounded-2xl p-6`}>
          <p role="alert" className="text-sm leading-6">{error}</p>
          <button type="button" onClick={reload} className="button-primary mt-5">Try again</button>
        </div>
      )}
      {!loading && !error && empty && (
        <div className={`${cardSurface} rounded-2xl p-7 sm:p-10`}>
          <Ticket size={28} className="mb-5 text-deep-primary" aria-hidden="true" />
          <h3 className="text-xl">{data.count > 0 ? "You’ve reached the end." : section === "tickets" ? "Your next great night is waiting." : "Your purchases will appear here."}</h3>
          <p className="mt-3 max-w-lg text-xs leading-6 text-subtle">{data.count > 0 ? "Go back a page to see your account activity." : section === "tickets" ? "Once your payment is confirmed, each ticket appears here with its own QR code for entry." : "Keep track of payments and check the status of a pending purchase."}</p>
          {data.count === 0 && <Link to="/events" className="button-primary mt-6">Explore events <ArrowUpRight size={17} aria-hidden="true" /></Link>}
        </div>
      )}
      {!loading && !error && tickets.length > 0 && (
        <ul className="event-collection" aria-label="Your tickets">{tickets.map((ticket) => <li key={ticket.ticket_id} className="min-w-0 snap-start"><AccountTicketCard ticket={ticket} /></li>)}</ul>
      )}
      {!loading && !error && transactions.length > 0 && <AccountPurchases transactions={transactions} />}
      {!loading && !error && data && (data.count > pageSize || offset > 0) && (
        <nav className="mt-7 flex items-center justify-between gap-3" aria-label="Account pagination">
          <button type="button" disabled={offset === 0} onClick={() => onPageChange(page - 1)} className="inline-flex min-h-11 items-center gap-2 font-display text-xs disabled:opacity-35"><ArrowLeft size={16} aria-hidden="true" /> Previous</button>
          <p className="text-[11px] text-subtle">{offset < data.count ? `${offset + 1}–${Math.min(offset + pageSize, data.count)} of ${data.count}` : `Page ${page}`}</p>
          <button type="button" disabled={offset + pageSize >= data.count} onClick={() => onPageChange(page + 1)} className="inline-flex min-h-11 items-center gap-2 font-display text-xs disabled:opacity-35">Next <ArrowRight size={16} aria-hidden="true" /></button>
        </nav>
      )}
    </>
  );
}
