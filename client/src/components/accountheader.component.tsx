import { LayoutDashboard, Settings2 } from "lucide-react";
import { Link } from "react-router-dom";
import type { AccountUser } from "../lib/api";
import { cardSurface } from "../lib/ui-styles";
import ProfileAvatar from "./profileavatar.component";
import Reveal from "./reveal.component";

export default function AccountHeader({ user, onEditProfile }: { user: AccountUser; onEditProfile: () => void }) {
  return (
    <Reveal as="header" immediate className={`${cardSurface} rounded-2xl p-5 sm:p-7`}>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex min-w-0 max-w-full items-center gap-4 sm:gap-5">
          <ProfileAvatar user={user} className="size-14 shrink-0 text-xl sm:size-20 sm:text-2xl" />
          <div className="min-w-0">
            <p className="mb-1 font-display text-[10px] font-medium tracking-[.14em] text-deep-primary uppercase">Your Sunsowt account</p>
            <h1 className="break-words text-[23px] leading-tight tracking-[-.035em] sm:text-3xl">{user.firstname} {user.lastname}</h1>
            <p className="mt-2 text-xs leading-5 text-subtle">Your nights, all in one place.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user.is_admin && (
            <Link to="/admin" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-display text-xs font-medium text-ink text-white transition-colors hover:bg-[#ff914d]">
              <LayoutDashboard size={15} aria-hidden="true" /> Admin dashboard
            </Link>
          )}
          <button type="button" onClick={onEditProfile} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 font-display text-xs font-medium transition-colors hover:bg-surface-muted">
            <Settings2 size={15} aria-hidden="true" /> Edit profile
          </button>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {[`@${user.username}`, user.email].map((value) => (
          <span key={value} className="max-w-full rounded-full border border-line bg-surface-muted px-3 py-1.5 font-display text-[11px] break-all text-subtle">{value}</span>
        ))}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-muted px-3 py-1.5 font-display text-[10px] text-foreground">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-foreground" /> Signed in
        </span>
      </div>
    </Reveal>
  );
}
