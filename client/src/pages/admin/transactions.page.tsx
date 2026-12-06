import Reveal from "../../components/reveal.component";
import { useState } from "react";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useApiResource } from "../../hooks/useApiResource";
import { formatDate, formatMoney } from "../../lib/api";
import { adminQuery, transactionStates } from "../../lib/admin-api";
import type { AdminTransaction } from "../../lib/admin-api";
import { adminIconButton, adminInput, adminPanel, adminTable, adminTableWrap, } from "../../lib/admin-styles";
import TransactionDetails from "../../components/admin/transactiondetails.component";
import { PageHeading, Pagination, ResourceState, SearchForm, TransactionBadge, } from "../../components/admin";

const pageSize = 20;

export default function TransactionsPage() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [searchBy, setSearchBy] = useState("email");
  const [status, setStatus] = useState(params.get("status") || "");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<AdminTransaction | null>(null);
  const resource = useApiResource<{
    count: number;
    transactions: AdminTransaction[];
  }>(
    adminQuery("transactions", {
      [searchBy]: search,
      transaction_status: status,
      offset,
      limit: pageSize,
    }),
  );
  return (
    <>
      <PageHeading
        eyebrow="Every booking, accounted for"
        title="Transactions"
        description="Track payments and see the details behind every order."
      >
        <span className="hidden max-w-66 items-start gap-2 text-[10px] leading-relaxed text-subtle min-[1181px]:flex">
          <ShieldCheck
            size={17}
            className="mt-0.5 shrink-0 text-deep-primary"
            aria-hidden="true"
          />
          Payment verification is handled securely by the server.
        </span>
      </PageHeading>
      <Reveal delay={0.08} className={adminPanel}>
        <SearchForm
          placeholder={
            searchBy === "email"
              ? "Search buyer emails…"
              : "Search payment references…"
          }
          onSearch={(value) => {
            setSearch(value);
            setOffset(0);
          }}
        >
          <label className="sr-only" htmlFor="order-search-field">
            Search by
          </label>
          <select
            className={adminInput}
            id="order-search-field"
            value={searchBy}
            onChange={(event) => {
              setSearchBy(event.target.value);
              setOffset(0);
            }}
          >
            <option value="email">Buyer email</option>
            <option value="transaction_reference">Reference</option>
          </select>
          <label className="sr-only" htmlFor="order-status-filter">
            Payment status
          </label>
          <select
            className={adminInput}
            id="order-status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All statuses</option>
            {Object.entries(transactionStates).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </SearchForm>
        <ResourceState
          {...resource}
          onRetry={resource.reload}
          empty={!resource.data?.transactions.length}
          emptyTitle="No transactions found"
          emptyMessage={
            status || search
              ? "Try a different payment status or search."
              : "Orders will appear when guests start booking tickets."
          }
        >
          <div className={adminTableWrap}>
            <table className={adminTable}>
              <thead>
                <tr>
                  <th>Buyer</th>
                  <th>Event</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {resource.data?.transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td data-label="Buyer">
                      <strong>
                        {transaction.buyer_firstname}{" "}
                        {transaction.buyer_lastname}
                      </strong>
                      <span>{transaction.email}</span>
                    </td>
                    <td data-label="Event">
                      <strong>{transaction.event_title}</strong>
                      <span>
                        {transaction.ticket_count} × {transaction.ticket_type}
                      </span>
                    </td>
                    <td data-label="Amount">
                      <strong>{formatMoney(transaction.total_price)}</strong>
                    </td>
                    <td data-label="Status">
                      <TransactionBadge
                        status={transaction.transaction_status}
                      />
                    </td>
                    <td data-label="Created">
                      {formatDate(transaction.created_at)}
                    </td>
                    <td data-label="Details">
                      <button
                        type="button"
                        className={adminIconButton}
                        aria-label={`View order ${transaction.transaction_reference}`}
                        onClick={() => setSelected(transaction)}
                      >
                        <ArrowUpRight size={17} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ResourceState>
        <Pagination
          offset={offset}
          size={pageSize}
          count={resource.data?.transactions.length || 0}
          onChange={setOffset}
          loading={resource.loading}
        />
      </Reveal>
      {selected && (
        <TransactionDetails
          transaction={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
