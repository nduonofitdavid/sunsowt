import { ArrowRight, ArrowUpRight, CalendarDays, CheckCheck, Mail, Ticket, Users, Wallet, } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useApiResource } from "../../hooks/useApiResource";
import { formatDate, formatMoney } from "../../lib/api";
import { adminButton, adminTextLink } from "../../lib/admin-styles";
import SalesChart from "../../components/admin/saleschart.component";
import StatCard from "../../components/admin/statcard.component";
import type { AdminOverview } from "../../lib/admin-api";
import { PageHeading, Panel, ResourceState, TransactionBadge, } from "../../components/admin";

export default function OverviewPage() {
  const { user } = useAuth();
  const resource = useApiResource<AdminOverview>("/admin/overview");
  const { data } = resource;
  return (
    <>
      <PageHeading
        eyebrow="The bigger picture"
        title={`Welcome back${user?.firstname ? `, ${user.firstname}` : ""}.`}
        description="Your events, guests, and everything that brings them together."
      >
        <Link to="/admin/events" className={adminButton}>
          <CalendarDays size={17} aria-hidden="true" />
          Manage events
        </Link>
      </PageHeading>
      <ResourceState {...resource} onRetry={resource.reload}>
        {data && (
          <>
            {(data.review_required_orders > 0 ||
              data.failed_notifications > 0) && (
              <div className="flex items-center gap-3 rounded-[10px] border border-[#f3e1c2] bg-[#fff1dd] px-4 py-3.5 sm:px-5">
                <span
                  className="size-2 shrink-0 rounded-full bg-[#d29a40]"
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <strong className="font-display text-[11px] font-medium text-[#684619] sm:text-xs">
                    A few things need your attention
                  </strong>
                  <p className="mt-0.5 text-[9px] text-[#8e6c3b] [&_a]:underline [&_a]:underline-offset-3 sm:text-[10px]">
                    {data.review_required_orders > 0 && (
                      <Link to="/admin/transactions?status=5">
                        {data.review_required_orders}{" "}
                        {data.review_required_orders === 1
                          ? "payment needs"
                          : "payments need"}{" "}
                        review
                      </Link>
                    )}
                    {data.review_required_orders > 0 &&
                      data.failed_notifications > 0 && <span> · </span>}
                    {data.failed_notifications > 0 && (
                      <Link to="/admin/emails?state=failed">
                        {data.failed_notifications}{" "}
                        {data.failed_notifications === 1
                          ? "email needs"
                          : "emails need"}{" "}
                        a retry
                      </Link>
                    )}
                  </p>
                </div>
                <ArrowUpRight size={19} aria-hidden="true" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5 min-[700px]:grid-cols-4 xl:gap-4">
              <StatCard
                icon={Wallet}
                label="Total revenue"
                value={formatMoney(data.revenue)}
                highlighted
              >
                {data.successful_orders.toLocaleString()} paid{" "}
                {data.successful_orders === 1 ? "order" : "orders"}
              </StatCard>
              <StatCard
                icon={Ticket}
                label="Tickets issued"
                value={data.total_tickets.toLocaleString()}
              >
                {data.checked_in_tickets.toLocaleString()} guests checked in
              </StatCard>
              <StatCard
                icon={CalendarDays}
                label="Upcoming events"
                value={data.upcoming_events.toLocaleString()}
              >
                {data.active_events.toLocaleString()} active ·{" "}
                {data.total_events.toLocaleString()} overall
              </StatCard>
              <StatCard
                icon={Users}
                label="Your community"
                value={data.total_users.toLocaleString()}
              >
                {data.active_users.toLocaleString()} active accounts
              </StatCard>
            </div>
            <div className="grid gap-4.5 min-[700px]:grid-cols-[minmax(0,1.6fr)_minmax(240px,1fr)] min-[700px]:gap-4 xl:gap-5">
              <Panel
                title="A little sales energy"
                caption="Paid orders from the most recent transaction activity."
                action={
                  <Link className={adminTextLink} to="/admin/transactions">
                    All transactions{" "}
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                }
              >
                <SalesChart transactions={data.recent_transactions} />
              </Panel>
              <Panel
                title="At the door"
                caption="Every ticket. One admission."
                className="!border-line !bg-surface-muted"
              >
                <div className="flex items-center gap-3.5 px-4.5 pt-2.5 pb-4.5 sm:px-6">
                  <span className="inline-flex size-13 shrink-0 items-center justify-center rounded-full border border-[#d4dac5] bg-[#e8eddc] text-[#788d52] sm:size-16 [&>svg]:size-6.5 sm:[&>svg]:size-8">
                    <CheckCheck size={32} aria-hidden="true" />
                  </span>
                  <strong className="font-display text-[28px] font-medium tracking-[-0.03em] sm:text-[32px]">
                    {data.checked_in_tickets.toLocaleString()}
                    <small className="mt-0.5 block font-sans text-[9px] font-normal tracking-normal text-subtle">
                      of {data.total_tickets.toLocaleString()} tickets checked
                      in
                    </small>
                  </strong>
                </div>
                <div
                  className="mx-4.5 h-1.5 overflow-hidden rounded-full bg-[#e1e5d7] sm:mx-6"
                  role="progressbar"
                  aria-label="Checked-in tickets"
                  aria-valuemin={0}
                  aria-valuemax={Math.max(data.total_tickets, 1)}
                  aria-valuenow={data.checked_in_tickets}
                >
                  <span
                    className="block h-full rounded-full bg-[#8b9d6a]"
                    style={{
                      width: `${data.total_tickets ? Math.min(100, (data.checked_in_tickets / data.total_tickets) * 100) : 0}%`,
                    }}
                  />
                </div>
                <Link
                  to="/admin/tickets"
                  className="mx-4.5 my-5 flex items-center justify-between gap-4 font-display text-[11px] text-deep-primary sm:mx-6"
                >
                  Open ticket desk <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link
                  to="/admin/emails"
                  className="flex items-center gap-2 border-t border-[#e1e4d5] px-4.5 py-4 text-[9px] text-subtle sm:px-6 [&>svg:last-child]:ml-auto"
                >
                  <Mail size={17} aria-hidden="true" />
                  <span>
                    {data.pending_notifications.toLocaleString()} emails
                    awaiting delivery
                  </span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </Panel>
            </div>
            <Panel
              title="Coming up next"
              caption="The next events on your calendar."
              action={
                <Link className={adminTextLink} to="/admin/events">
                  View events <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              }
            >
              {data.upcoming.length ? (
                <div className="divide-y divide-line border-t border-line">
                  {data.upcoming.map((event) => (
                    <Link
                      to={`/admin/events?event=${encodeURIComponent(event.id)}`}
                      key={event.id}
                      className="grid grid-cols-[46px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4.5 py-4 transition-colors hover:bg-surface-muted motion-reduce:transition-none sm:flex sm:gap-5 sm:px-6"
                    >
                      <span className="flex h-13 w-11.5 shrink-0 flex-col items-center justify-center rounded-[9px] bg-surface-muted font-display text-subtle">
                        <small className="text-[8px] leading-snug uppercase">
                          {new Intl.DateTimeFormat("en-NG", {
                            month: "short",
                          }).format(new Date(event.start_date))}
                        </small>
                        <strong className="text-[22px] leading-snug font-medium">
                          {new Date(event.start_date).getDate()}
                        </strong>
                      </span>
                      <div className="min-w-0 flex-1 [&>h3]:text-xs [&>h3]:font-medium [&>h3]:tracking-[-0.015em] sm:[&>h3]:text-[13px] [&>p]:mt-1 [&>p]:text-[9px] [&>p]:text-subtle">
                        <h3>{event.title}</h3>
                        <p>
                          {event.location} ·{" "}
                          {new Intl.DateTimeFormat("en-NG", {
                            hour: "numeric",
                            minute: "2-digit",
                          }).format(new Date(event.start_date))}
                        </p>
                      </div>
                      <div className="col-start-2 min-w-0 font-display text-[10px] sm:w-37.5 sm:shrink-0 sm:text-xs [&_small]:text-[9px] [&_small]:text-subtle">
                        <span>
                          {event.sold_tickets.toLocaleString()}{" "}
                          <small>
                            / {event.ticket_count.toLocaleString()} sold
                          </small>
                        </span>
                        <div className="mt-1.5 h-1 max-w-44 overflow-hidden rounded-full bg-[#ecece3] sm:mt-2 sm:h-1.25 sm:max-w-none">
                          <span
                            className="block h-full rounded-full bg-[#e58a4e]"
                            style={{
                              width: `${event.ticket_count ? Math.min(100, (event.sold_tickets / event.ticket_count) * 100) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                      <ArrowUpRight
                        className="ml-2 hidden shrink-0 text-[#9a9d90] sm:block"
                        size={18}
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="px-4.5 pt-4 pb-7.5 text-[11px] leading-loose text-subtle sm:px-6">
                  Your next great night starts with a new event.{" "}
                  <Link
                    className="ml-1 inline-flex items-center gap-2 text-[#b35c27]"
                    to="/admin/events"
                  >
                    Create one <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </Panel>
            <div className="grid items-start gap-4.5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:gap-5">
              <Panel
                title="Latest orders"
                caption="Recent activity across all events."
                action={
                  <Link className={adminTextLink} to="/admin/transactions">
                    View all <ArrowUpRight size={15} aria-hidden="true" />
                  </Link>
                }
              >
                {data.recent_transactions.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-[10px] [&_th]:border-y [&_th]:border-line [&_th]:bg-surface-muted [&_th]:px-4.5 [&_th]:py-3 [&_th]:font-normal [&_th]:whitespace-nowrap [&_th]:text-subtle [&_td]:border-b [&_td]:border-line [&_td]:px-4.5 [&_td]:py-4 [&_td]:align-middle [&_td]:text-subtle [&_tr:last-child_td]:border-b-0 [&_td>strong]:block [&_td>strong]:max-w-56 [&_td>strong]:truncate [&_td>strong]:font-normal [&_td>strong]:text-foreground [&_td>span:not([data-status-badge])]:mt-1 [&_td>span:not([data-status-badge])]:block [&_td>span:not([data-status-badge])]:max-w-56 [&_td>span:not([data-status-badge])]:truncate [&_td>span:not([data-status-badge])]:text-[9px] [&_td>span:not([data-status-badge])]:text-subtle">
                      <thead>
                        <tr>
                          <th>Guest / event</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recent_transactions
                          .slice(0, 5)
                          .map((transaction) => (
                            <tr key={transaction.id}>
                              <td>
                                <strong>{transaction.buyer_email}</strong>
                                <span>{transaction.event_title}</span>
                              </td>
                              <td>{formatMoney(transaction.total_price)}</td>
                              <td>
                                <TransactionBadge status={transaction.status} />
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="px-4.5 pt-4 pb-7.5 text-[11px] leading-loose text-subtle sm:px-6">
                    Your first order will appear here.
                  </div>
                )}
              </Panel>
              <Panel
                title="Behind the scenes"
                caption="Recent changes by your team."
              >
                {data.activity.length ? (
                  <ol className="m-0 list-none px-4.5 pb-2 sm:px-5.5">
                    {data.activity.slice(0, 5).map((record) => (
                      <li
                        className="relative flex gap-3 pb-5.5 not-last:before:absolute not-last:before:top-2 not-last:before:bottom-0 not-last:before:left-1 not-last:before:w-px not-last:before:bg-[#e6e8dc]"
                        key={record.id}
                      >
                        <span
                          className="relative z-1 mt-1.5 size-2.25 shrink-0 rounded-full border-2 border-[#f6f7f0] bg-[#b6bd9f] outline outline-[#dce1ce]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-[10px] leading-loose">
                            {record.description}
                          </p>
                          <small className="mt-1 block text-[8px] text-subtle">
                            {record.actor_name || "Sunsowt team"} ·{" "}
                            {formatDate(record.performed_at)}
                          </small>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="px-4.5 pt-4 pb-7.5 text-[11px] leading-loose text-subtle sm:px-6">
                    Changes to events will appear here.
                  </div>
                )}
              </Panel>
            </div>
          </>
        )}
      </ResourceState>
    </>
  );
}
