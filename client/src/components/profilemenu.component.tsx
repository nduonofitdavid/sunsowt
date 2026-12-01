import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, ArrowUpRight, ChevronDown, LayoutDashboard, LoaderCircle, LogIn, LogOut, ReceiptText, Settings2, Ticket } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import ProfileAvatar from "./profileavatar.component";
import { ThemePicker } from "./themepicker.component";

const actionClass =
  "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left font-display text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:bg-surface-muted";

export default function ProfileMenu() {
  const { user, status, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const open = openedAt === location.key && Boolean(user);
  const close = () => setOpenedAt(null);

  useEffect(() => {
    if (!open) return;
    const pointerDown = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpenedAt(null);
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpenedAt(null);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", pointerDown);
    document.addEventListener("keydown", keyDown);
    return () => {
      document.removeEventListener("pointerdown", pointerDown);
      document.removeEventListener("keydown", keyDown);
    };
  }, [open]);

  const focusAction = (last = false) => {
    setOpenedAt(location.key);
    requestAnimationFrame(() => {
      const actions = panel.current?.querySelectorAll<HTMLElement>(
        "[data-profile-action]",
      );
      actions?.[last ? actions.length - 1 : 0]?.focus();
    });
  };

  if (!user && status === "loading")
    return (
      <span
        role="status"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-3 text-xs text-white/75"
      >
        <LoaderCircle
          size={18}
          aria-hidden="true"
          className="animate-spin motion-reduce:animate-none"
        />
        <span className="sr-only sm:not-sr-only">Checking account…</span>
      </span>
    );

  if (!user && status === "unavailable")
    return (
      <Link
        to="/account"
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-400/50 px-3 text-xs text-amber-200"
        aria-label="Account unavailable. Open your account to try again."
      >
        <AlertCircle size={18} aria-hidden="true" />
        <span className="hidden sm:inline">Account unavailable</span>
      </Link>
    );

  if (!user)
    return (
      <Link
        to={`/auth/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 font-display text-xs font-semibold text-ink transition-colors hover:bg-orange-300 sm:px-5"
      >
        <LogIn size={16} aria-hidden="true" className="hidden xs:block" /> Sign
        in
      </Link>
    );

  const fullName = [user.firstname, user.lastname].filter(Boolean).join(" ");
  const displayName = fullName || user.username || "Your account";
  const accountLinks = [
    { to: "/account?section=tickets", label: "My tickets", icon: Ticket },
    {
      to: "/account?section=transactions",
      label: "Purchase history",
      icon: ReceiptText,
    },
    {
      to: "/account?section=profile",
      label: "Profile & settings",
      icon: Settings2,
    },
    ...(user.is_admin
      ? [{ to: "/admin", label: "Admin dashboard", icon: LayoutDashboard }]
      : []),
  ];

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      close();
      navigate("/");
    } catch {
      // The auth provider clears this device and explains a failed revocation.
      close();
      navigate("/auth/login");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div
      ref={container}
      className="relative shrink-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-label={`${displayName}, signed in. ${open ? "Close" : "Open"} account menu`}
        onClick={() => setOpenedAt(open ? null : location.key)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            focusAction(event.key === "ArrowUp");
          }
        }}
        className="flex min-h-11 items-center gap-2.5 rounded-full border border-white/25 bg-white/5 p-1 transition-colors hover:border-primary/70 hover:bg-white/10 sm:pr-3"
      >
        <span className="relative inline-flex size-9 shrink-0">
          <ProfileAvatar user={user} className="size-9 text-xs" />
          <span aria-hidden="true" className="absolute right-0.5 bottom-0.5 size-2 rounded-full border border-black bg-emerald-400" />
        </span>
        <span className="hidden text-left sm:block">
          <span className="block max-w-28 truncate font-display text-xs font-medium leading-4 text-white">
            {user.firstname || user.username || "Your account"}
          </span>
          <span className="block text-[10px] leading-4 text-white/65">
            Signed in
          </span>
        </span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`hidden text-white/60 transition-transform sm:block ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          ref={panel}
          id={`${id}-panel`}
          role="region"
          aria-label="Your account"
          className="absolute right-0 top-[calc(100%+14px)] z-[70] max-h-[calc(100dvh-88px)] w-[min(22rem,calc(100vw-40px))] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface text-foreground shadow-[0_16px_60px_rgba(0,0,0,0.25)] max-sm:fixed max-sm:top-[72px] max-sm:right-5"
        >
          <div className="flex items-center gap-3 border-b border-line bg-surface-muted px-5 py-5">
            <ProfileAvatar user={user} className="size-12 text-sm" />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold">
                {displayName}
              </p>
              {user.username && (
                <p className="truncate text-[11px] text-subtle">
                  @{user.username}
                </p>
              )}
              <p className="mt-1 truncate text-xs text-subtle">{user.email}</p>
            </div>
          </div>
          <nav aria-label="Account navigation" className="space-y-1 p-2">
            {accountLinks.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                data-profile-action
                onClick={close}
                className={actionClass}
              >
                <Icon size={18} aria-hidden="true" className="text-subtle" />
                {label}
                <ArrowUpRight
                  size={14}
                  aria-hidden="true"
                  className="ml-auto text-subtle"
                />
              </Link>
            ))}
          </nav>
          <div className="border-t border-line px-3 py-3">
            <ThemePicker />
          </div>
          <div className="border-t border-line p-2">
            <button
              type="button"
              data-profile-action
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className={`${actionClass} disabled:opacity-50`}
            >
              {signingOut ? (
                <LoaderCircle
                  size={18}
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : (
                <LogOut size={18} aria-hidden="true" className="text-subtle" />
              )}
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
