import { lazy, Suspense, useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronRight, LayoutDashboard, LogOut, Mail, ReceiptText, ScanLine, Ticket, Users, } from "lucide-react";
import { Link, NavLink, Route, Routes, useLocation, } from "react-router-dom";
import sunWhiteScale from "../../assets/icons/sunscale1.svg";
import { useAuth } from "../../hooks/useAuth";
import { errorMessage } from "../../lib/api";
import ProfileAvatar from "../../components/profileavatar.component";
import { ThemePicker } from "../../components/themepicker.component";
import NotFound from "../notfound.page";

const OverviewPage = lazy(() => import("./overview.page"));
const EventsPage = lazy(() => import("./events.page"));
const TicketsPage = lazy(() => import("./tickets.page"));
const ScannerPage = lazy(() => import("./scanner.page"));
const TransactionsPage = lazy(() => import("./transactions.page"));
const CustomersPage = lazy(() => import("./customers.page"));
const EmailsPage = lazy(() => import("./emails.page"));

const navigation = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/events", label: "Events", icon: CalendarDays },
  { to: "/admin/tickets", label: "Tickets & entry", icon: Ticket },
  { to: "/admin/scan", label: "Scan & verify", icon: ScanLine },
  { to: "/admin/transactions", label: "Transactions", icon: ReceiptText },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/emails", label: "Email delivery", icon: Mail },
];

export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const current = navigation.find((item) =>
    item.end
      ? location.pathname === item.to || location.pathname === `${item.to}/`
      : location.pathname === item.to || location.pathname === `${item.to}/`,
  );
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const logout = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } catch (error) {
      setSignOutError(errorMessage(error));
    } finally {
      setSigningOut(false);
    }
  };
  return (
    <div className="min-h-dvh bg-canvas text-[13px] leading-relaxed text-foreground">
      <a
        href="#admin-content"
        className="fixed top-3 left-3 z-50 -translate-y-[160%] rounded-lg bg-primary px-4 py-3 text-xs font-semibold text-ink focus:translate-y-0"
      >
        Skip to workspace
      </a>
      <aside className="relative z-25 [--focus-color:var(--color-primary)] grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 bg-[#171717] px-4 pt-4 text-[#f5f5f5] sm:px-6 min-[960px]:fixed min-[960px]:inset-y-0 min-[960px]:left-0 min-[960px]:flex min-[960px]:w-52 min-[960px]:flex-col min-[960px]:items-stretch min-[960px]:overflow-y-auto min-[960px]:px-3.5 min-[960px]:pt-8 min-[960px]:pb-5 xl:w-58 xl:px-4.5 min-[1600px]:w-63 min-[1600px]:px-5.5">
        <Link
          to="/admin"
          className="flex min-w-0 items-center gap-3 pb-4 min-[960px]:flex-col min-[960px]:items-start min-[960px]:gap-2.5 min-[960px]:px-3.5 min-[960px]:pb-8"
          aria-label="Sunsowt admin overview"
        >
          <img
            src={sunWhiteScale}
            alt="Sunsowt"
            width={140}
            height={30}
            className="h-auto w-28 shrink-0 sm:w-31 min-[960px]:w-33"
          />
          <span className="hidden font-display text-[9px] tracking-[0.2em] text-[#b6b6b6] uppercase md:block min-[960px]:text-[10px]">
            Backstage
          </span>
        </Link>
        <p className="hidden px-3.5 pb-3 text-[9px] tracking-[0.14em] text-[#b0b0b0] uppercase min-[960px]:block">
          Your workspace
        </p>
        <nav
          className="order-3 col-span-full -mx-4 flex gap-1 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-6 sm:px-5 min-[960px]:order-none min-[960px]:mx-0 min-[960px]:flex-col min-[960px]:overflow-visible min-[960px]:px-0"
          aria-label="Administration"
        >
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `group relative flex min-h-11 shrink-0 items-center gap-2 rounded-t-lg px-3 pt-3 pb-4 text-[10px] whitespace-nowrap transition-colors motion-reduce:transition-none min-[960px]:min-h-11.5 min-[960px]:gap-3 min-[960px]:rounded-lg min-[960px]:px-3.5 min-[960px]:py-3 min-[960px]:text-[11px] ${isActive ? "bg-[#2b2b2b] text-white before:absolute before:inset-x-3 before:bottom-0 before:h-0.5 before:rounded-full before:bg-primary min-[960px]:before:inset-x-auto min-[960px]:before:bottom-auto min-[960px]:before:left-0 min-[960px]:before:h-5 min-[960px]:before:w-0.75" : "text-[#c4c4c4] hover:bg-[#252525] hover:text-white"}`
              }
            >
              <Icon
                size={19}
                aria-hidden="true"
                className="size-4 shrink-0 group-aria-[current=page]:text-primary min-[960px]:size-4.75"
              />
              <span>{label}</span>
              <ChevronRight
                size={14}
                aria-hidden="true"
                className="ml-auto hidden text-primary opacity-0 group-aria-[current=page]:opacity-100 min-[960px]:block"
              />
            </NavLink>
          ))}
        </nav>
        <div className="order-2 flex flex-wrap justify-end gap-x-3 pb-4 min-[960px]:order-none min-[960px]:mt-auto min-[960px]:block min-[960px]:px-2.5 min-[960px]:pt-8 min-[960px]:pb-0">
          <div className="relative mb-5 hidden overflow-hidden rounded-xl border border-[#3a3a3a] bg-[#222222] px-3.5 py-4 min-[960px]:block">
            <h3 className="max-w-30 text-sm leading-normal font-medium text-[#f5f5f5]">
              Great nights start here.
            </h3>
            <p className="mt-2 text-[9px] text-[#b6b6b6]">
              A little planning. A lot of energy.
            </p>
          </div>
          <Link
            to="/"
            className="flex min-h-9 items-center gap-1.5 p-1 text-[9px] text-[#c4c4c4] transition-colors hover:text-white motion-reduce:transition-none min-[960px]:min-h-9.5 min-[960px]:w-full min-[960px]:gap-2.5 min-[960px]:text-[10px]"
          >
            <span className="hidden sm:inline">Visit the website</span>
            <span className="sm:hidden">Website</span>{" "}
            <ArrowUpRight
              size={16}
              aria-hidden="true"
              className="size-3.5 min-[960px]:ml-auto min-[960px]:size-4"
            />
          </Link>
          <button
            type="button"
            disabled={signingOut}
            className="flex min-h-9 items-center gap-1.5 p-1 text-[9px] text-[#c4c4c4] transition-colors hover:text-white disabled:opacity-45 motion-reduce:transition-none min-[960px]:min-h-9.5 min-[960px]:w-full min-[960px]:gap-2.5 min-[960px]:text-[10px]"
            onClick={() => void logout()}
          >
            <LogOut
              size={17}
              aria-hidden="true"
              className="size-3.5 min-[960px]:size-4.25"
            />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
          {signOutError && (
            <p role="alert" className="max-w-44 rounded-md border border-white/40 px-2 py-1.5 text-[10px] text-white">
              {signOutError}
            </p>
          )}
        </div>
      </aside>
      <div className="flex min-h-dvh min-w-0 flex-col min-[960px]:ml-52 xl:ml-58 min-[1600px]:ml-63">
        <header className="flex min-h-16 items-center justify-between gap-4 bg-surface px-4 py-3 sm:px-6 min-[960px]:min-h-20 xl:px-[clamp(24px,3.5vw,54px)]">
          <div className="flex min-w-0 items-center gap-1.5 text-[9px] text-subtle sm:gap-3 sm:text-[10px]">
            Workspace <ChevronRight size={13} aria-hidden="true" />
            <span className="truncate text-foreground">
              {current?.label || "Page not found"}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
          <ThemePicker compact />
          <Link
            to="/account?section=profile"
            aria-label="Open your profile and settings"
            className="flex shrink-0 items-center gap-2.5 rounded-full p-1 transition-colors hover:bg-surface-muted"
          >
            <div className="hidden text-right text-[9px] min-[390px]:grid min-[960px]:text-[10px]">
              <strong className="max-w-36 truncate font-normal text-foreground">
                {user?.firstname} {user?.lastname}
              </strong>
              <span className="text-[8px] text-subtle min-[960px]:text-[9px]">
                Administrator
              </span>
            </div>
            {user && <ProfileAvatar user={user} className="size-9 text-xs" />}
          </Link>
          </div>
        </header>
        <main
          id="admin-content"
          className="mx-auto flex w-full max-w-390 flex-1 flex-col gap-4.5 px-4 pt-6 pb-9 outline-none sm:gap-6 sm:px-6 sm:pt-7 sm:pb-12 min-[960px]:pt-8 xl:px-[clamp(24px,3.5vw,54px)]"
          tabIndex={-1}
        >
          <Suspense fallback={<p role="status" className="py-6 text-xs text-subtle">Opening workspace…</p>}>
            <Routes>
              <Route index element={<OverviewPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="tickets" element={<TicketsPage />} />
              <Route path="scan" element={<ScannerPage />} />
              <Route path="transactions" element={<TransactionsPage />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="emails" element={<EmailsPage />} />
              <Route path="*" element={<NotFound title="This workspace page isn’t available." message="Check the address, or return to your dashboard to manage events, tickets, and customers." backTo="/admin" backLabel="Back to dashboard" embedded />} />
            </Routes>
          </Suspense>
        </main>
        <footer className="flex items-center justify-between gap-3.5 bg-canvas px-4 py-5 text-[9px] text-subtle sm:px-6 xl:px-[clamp(24px,3.5vw,54px)]">
          <span>Sunsowt Entertainment</span>
          <span className="hidden sm:inline">
            Made for the moments that matter.
          </span>
        </footer>
      </div>
    </div>
  );
}
