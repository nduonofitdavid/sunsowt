import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  LogOut,
  Ticket,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/auth.context";
import { useApiResource } from "../hooks/useApiResource";
import { errorMessage, formatDate, formatMoney } from "../lib/api";
import type { AccountTicket, AccountTransaction } from "../lib/api";

interface TicketPage {
  count: number;
  tickets: AccountTicket[];
}
interface TransactionPage {
  count: number;
  transactions: AccountTransaction[];
}
const transactionStatuses: Record<number, string> = {
  1: "Pending",
  2: "Unsuccessful",
  3: "Paid",
  4: "Refunded",
  5: "Needs review",
};
export const ticketStatuses: Record<AccountTicket["status"], string> = {
  issued: "Ready to use",
  used: "Checked in",
  revoked: "Revoked",
  expired: "Event ended",
  unavailable: "Event unavailable",
};

export default function AccountPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState<"tickets" | "transactions">("tickets");
  const [offset, setOffset] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const { data, loading, error, reload } = useApiResource<
    TicketPage | TransactionPage
  >(`/users/my-${section}?offset=${offset}&limit=12`);
  const tickets = data && "tickets" in data ? data.tickets : [];
  const transactions = data && "transactions" in data ? data.transactions : [];
  const logout = async () => {
    setSigningOut(true);
    setSignOutError("");
    try {
      await signOut();
      navigate("/auth/login", { replace: true });
    } catch (error) {
      setSignOutError(errorMessage(error));
    } finally {
      setSigningOut(false);
    }
  };
  return (
    <section className="page-shell section-space">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow mb-4">Your account</p>
          <h1 className="section-heading">
            Good to see you, {user?.firstname}.
          </h1>
          <p className="muted mt-3 break-all text-xs">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          disabled={signingOut}
          className="inline-flex min-h-11 items-center gap-2 font-display text-sm text-ink/65 disabled:opacity-50"
        >
          <LogOut size={17} aria-hidden="true" />
          {signingOut ? "Signing out…" : "Sign out of all devices"}
        </button>
      </div>
      {signOutError && (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800"
        >
          Sign out was not completed. {signOutError}
        </p>
      )}
      <div
        className="mt-9 mb-8 flex flex-wrap gap-2"
        aria-label="Account sections"
      >
        {(
          [
            ["tickets", "My tickets"],
            ["transactions", "Purchase history"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={section === value}
            onClick={() => {
              setSection(value);
              setOffset(0);
            }}
            className={`min-h-11 rounded-full px-5 py-3 font-display text-sm ${section === value ? "bg-ink text-white" : "bg-white text-ink/65"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <h2 className="sr-only">
        {section === "tickets" ? "My tickets" : "Purchase history"}
      </h2>
      {loading && (
        <p className="muted py-12 text-sm" role="status">
          Loading your {section === "tickets" ? "tickets" : "purchases"}…
        </p>
      )}
      {error && (
        <div className="rounded-2xl bg-white p-6">
          <p role="alert" className="text-sm leading-6">
            {error}
          </p>
          <button
            type="button"
            onClick={reload}
            className="button-primary mt-5"
          >
            Try again
          </button>
        </div>
      )}
      {!loading && !error && data?.count === 0 && (
        <div className="rounded-3xl bg-white/70 p-7 sm:p-10">
          <Ticket
            size={28}
            className="mb-6 text-deep-primary"
            aria-hidden="true"
          />
          <h3 className="text-xl">
            {section === "tickets"
              ? "Your next great night is waiting."
              : "Your purchases will appear here."}
          </h3>
          <p className="muted mt-3 max-w-lg text-sm">
            {section === "tickets"
              ? "Once your payment is confirmed, each ticket appears here with its own QR code for entry."
              : "Keep track of payments and check the status of a pending purchase."}
          </p>
          <Link to="/events" className="button-primary mt-6">
            Explore events
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      )}
      {!loading && !error && tickets.length > 0 && (
        <ul
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
          aria-label="Your tickets"
        >
          {tickets.map((ticket) => (
            <li key={ticket.ticket_id}>
              <Link
                to={`/account/tickets/${ticket.ticket_id}`}
                className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-white"
              >
                <div className="relative aspect-[16/7] overflow-hidden bg-ink">
                  <img
                    src={ticket.event_image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1.5 font-display text-[10px]">
                    {ticketStatuses[ticket.status]}
                  </span>
                </div>
                <div className="p-5">
                  <p className="text-xs text-deep-primary">
                    {ticket.ticket_type} · 1 admission
                  </p>
                  <h3 className="mt-2 text-xl">{ticket.event_title}</h3>
                  <p className="muted mt-3 text-xs">
                    {formatDate(ticket.start_date)}
                    <br />
                    {ticket.location}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 font-display text-xs font-semibold">
                    View ticket
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && transactions.length > 0 && (
        <ul className="space-y-4" aria-label="Purchase history">
          {transactions.map((transaction) => (
            <li
              key={transaction.transaction_id}
              className="rounded-2xl bg-white p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="mb-2 font-display text-xs text-deep-primary">
                    {transactionStatuses[transaction.transaction_status] ||
                      "Unknown status"}
                  </p>
                  <h3 className="text-lg">{transaction.event_title}</h3>
                  <p className="muted mt-2 text-xs">
                    {transaction.ticket_count} × {transaction.ticket_type} ·{" "}
                    {formatDate(transaction.created_at)}
                  </p>
                </div>
                <p className="font-display font-semibold">
                  {formatMoney(transaction.total_price)}
                </p>
              </div>
              <p className="mt-4 break-all font-display text-[11px] text-ink/55">
                Reference: {transaction.transaction_reference}
              </p>
              {[1, 2].includes(transaction.transaction_status) && (
                <Link
                  to={`/payment/verify?reference=${encodeURIComponent(transaction.transaction_reference)}`}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 font-display text-xs text-deep-primary"
                >
                  Check payment status
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
              {transaction.transaction_status === 5 && (
                <Link
                  to="/contact-us"
                  className="mt-4 inline-flex min-h-11 items-center gap-2 font-display text-xs text-deep-primary"
                >
                  Contact us with this reference
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && data && data.count > 12 && (
        <nav
          className="mt-8 flex items-center justify-between gap-4"
          aria-label="Account pagination"
        >
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset((value) => Math.max(0, value - 12))}
            className="inline-flex min-h-11 items-center gap-2 font-display text-sm disabled:opacity-35"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Previous
          </button>
          <p className="text-xs text-ink/60">
            {offset + 1}–{Math.min(offset + 12, data.count)} of {data.count}
          </p>
          <button
            type="button"
            disabled={offset + 12 >= data.count}
            onClick={() => setOffset((value) => value + 12)}
            className="inline-flex min-h-11 items-center gap-2 font-display text-sm disabled:opacity-35"
          >
            Next
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}
