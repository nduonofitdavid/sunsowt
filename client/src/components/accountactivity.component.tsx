import { ArrowLeft, ArrowRight, ArrowUpRight, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import type { AccountTransaction } from "../lib/api";
import type { TicketOrderPage } from "../lib/order-types";
import { cardSurface } from "../lib/ui-styles";
import AccountPurchases from "./accountpurchases.component";
import AccountTicketCard from "./accountticketcard.component";
import Reveal from "./reveal.component";
import ResourceRefresh from "./resourcerefresh.component";

interface TransactionPage { count: number; transactions: AccountTransaction[] }
const pageSize = 12;

export default function AccountActivity({ section, page, onPageChange }: { section: "tickets" | "transactions"; page: number; onPageChange: (page: number) => void }) {
  const offset = (page - 1) * pageSize;
  const resource = section === "tickets" ? "orders" : "transactions";
  const { data, loading, error, reload } = useApiResource<TicketOrderPage | TransactionPage>(`/users/my-${resource}?offset=${offset}&limit=${pageSize}`, { maxAge: 30_000 });
  const orders = data && "orders" in data ? data.orders : [];
  const transactions = data && "transactions" in data ? data.transactions : [];
  const empty = data && !orders.length && !transactions.length;

  return (
    <>
      <Reveal className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl tracking-tight">{section === "tickets" ? "My tickets" : "Purchase history"}</h2>
          <p className="mt-2 text-xs leading-6 text-subtle">{section === "tickets" ? "One card per purchase. Open it to manage your guests and individual passes." : "Every purchase, payment, and reference in one place."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <ResourceRefresh loading={loading} onRefresh={reload} label={`Refresh ${section === "tickets" ? "ticket purchases" : "purchase history"}`} />
          <Link to="/events" className="inline-flex min-h-11 items-center gap-2 font-display text-xs font-semibold text-deep-primary">Explore events <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
      </Reveal>
      {loading && <p className={`${cardSurface} rounded-2xl p-7 text-sm text-subtle`} role="status">Loading your {section === "tickets" ? "tickets" : "purchases"}…</p>}
      {error && (
        <div className={`${cardSurface} rounded-2xl p-6`}>
          <p role="alert" className="text-sm leading-6">{error}</p>
          <button type="button" onClick={reload} className="button-primary mt-5">Try again</button>
        </div>
      )}
      {!loading && !error && empty && (
        <Reveal className={`${cardSurface} rounded-2xl p-7 sm:p-10`}>
          <Ticket size={28} className="mb-5 text-deep-primary" aria-hidden="true" />
          <h3 className="text-xl">{data.count > 0 ? "You’ve reached the end." : section === "tickets" ? "Your next great night is waiting." : "Your purchases will appear here."}</h3>
          <p className="mt-3 max-w-lg text-xs leading-6 text-subtle">{data.count > 0 ? "Go back a page to see your account activity." : section === "tickets" ? "After payment, your purchase appears here with every individual ticket inside. Tickets you accept from friends appear here too." : "Keep track of payments and check the status of a pending purchase."}</p>
          {data.count === 0 && <Link to="/events" className="button-primary mt-6">Explore events <ArrowUpRight size={17} aria-hidden="true" /></Link>}
        </Reveal>
      )}
      {!loading && !error && orders.length > 0 && (
        <div
          className="w-full overflow-x-auto overflow-y-hidden overscroll-x-contain scrollbar-none touch-pan-x cursor-grab active:cursor-grabbing pb-4 lg:overflow-x-visible lg:cursor-auto"
        >
          <ul
            className="flex w-max min-w-full flex-nowrap gap-x-7 gap-y-10 lg:w-full lg:flex-wrap"
            aria-label="Your ticket purchases"
          >
            {orders.map((order, index) => (
              <Reveal
                as="li"
                key={order.id}
                delay={Math.min(index, 3) * 0.04}
                className="w-[min(360px,88vw)] shrink-0 snap-start lg:w-auto lg:flex-[0_0_calc((100%_-_3.5rem)_/_3)]"
              >
                <AccountTicketCard order={order} />
              </Reveal>
            ))}
          </ul>
        </div>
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
