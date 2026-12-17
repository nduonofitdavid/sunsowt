import { useState } from "react";
import { LogOut, ReceiptText, Settings2, Ticket } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AccountActivity from "../components/accountactivity.component";
import AccountHeader from "../components/accountheader.component";
import AccountStats from "../components/accountstats.component";
import ProfileForm from "../components/profileform.component";
import { useAuth } from "../hooks/useAuth";
import { errorMessage } from "../lib/api";
import { cardSurface, feedbackError } from "../lib/ui-styles";

const sections = [
  { value: "tickets", label: "My tickets", icon: Ticket },
  { value: "transactions", label: "Purchase history", icon: ReceiptText },
  { value: "profile", label: "Profile & settings", icon: Settings2 },
] as const;

export default function AccountPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const selectedSection = params.get("section");
  const section = selectedSection === "transactions" || selectedSection === "profile" ? selectedSection : "tickets";
  const requestedPage = Number(params.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100000 ? requestedPage : 1;
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  const logout = async () => {
    if (signingOut) return;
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

  if (!user) return null;

  return (
    <>
    <section className="page-shell py-9 mt-20 text-white bg-black sm:py-12 lg:py-20">
      <AccountHeader user={user} onEditProfile={() => setParams({ section: "profile" })} />
      {section !== "profile" && <AccountStats />}
      <nav className={`${cardSurface} mt-8 mb-7 flex gap-1 overflow-x-auto rounded-xl p-1.5 sm:w-fit`} aria-label="Account sections">
        {sections.map(({ value, label, icon: Icon }) => (
          <button key={value} type="button" aria-current={section === value ? "page" : undefined} onClick={() => setParams({ section: value })} className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-3 font-display text-xs font-medium transition-colors sm:px-5 ${section === value ? "bg-primary text-white" : "text-subtle hover:bg-surface-muted hover:text-foreground"}`}>
            <Icon size={15} aria-hidden="true" /> {label}
          </button>
        ))}
      </nav>
      {section === "profile" ? <ProfileForm key={user.id} user={user} /> : <AccountActivity section={section} page={page} onPageChange={(nextPage) => setParams({ section, page: String(nextPage) })} />}
      <div className="mt-9 flex flex-wrap items-center justify-between gap-3 pt-5">
        <p className="text-[11px] leading-5 text-subtle">Signed in as {user.firstname} {user.lastname}</p>
        <button type="button" onClick={() => void logout()} disabled={signingOut} className="inline-flex min-h-11 items-center gap-2 font-display text-xs text-subtle disabled:opacity-50">
          <LogOut size={15} aria-hidden="true" /> {signingOut ? "Signing out…" : "Sign out of all devices"}
        </button>
      </div>
      {signOutError && <p role="alert" className={`${feedbackError} mt-3 rounded-xl border p-4 text-xs leading-6`}>Sign out was not completed. {signOutError}</p>}
    </section>
    <div className="border-t-1 border-t-midnight-gray"></div>
    </>
  );
}
