import { useEffect, useRef } from "react";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Brand from "./brand.component";
import ProfileMenu from "./profilemenu.component";
import { ThemePicker } from "./themepicker.component";

const navigation = [
  { path: "/", label: "Home" },
  { path: "/events", label: "Events" },
  { path: "/about", label: "Our story" },
  { path: "/collaborate", label: "Plan with us" },
  { path: "/contact-us", label: "Contact" },
];
const Nav = () => {
  const dialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const closeMenu = () => dialog.current?.close();

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const handleResize = () => {
      if (media.matches) dialog.current?.close();
    };
    media.addEventListener("change", handleResize);
    return () => {
      media.removeEventListener("change", handleResize);
      document.body.style.overflow = "";
    };
  }, []);

  const openMenu = () => {
    dialog.current?.showModal();
    document.body.style.overflow = "hidden";
    menuButton.current?.setAttribute("aria-expanded", "true");
  };
  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-black text-white">
      <nav
        aria-label="Main navigation"
        className="page-shell flex h-20 items-center justify-between gap-3 sm:gap-5"
      >
        <Brand light />
        <div className="hidden items-center gap-5 lg:flex xl:gap-7">
          {navigation.map(({ path, label }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              className={({ isActive }) =>
                `relative py-3 font-display text-[13px] font-medium transition-colors hover:text-primary ${isActive ? "text-primary after:absolute after:inset-x-0 after:bottom-1 after:mx-auto after:h-1 after:w-1 after:rounded-full after:bg-primary" : "text-white/75"}`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden sm:inline-flex"><ThemePicker compact /></span>
          <ProfileMenu />
          <button
            ref={menuButton}
            type="button"
            onClick={openMenu}
            aria-label="Open navigation menu"
            aria-haspopup="dialog"
            aria-expanded="false"
            aria-controls="mobile-navigation"
            className="flex size-11 items-center justify-center rounded-full border border-white/25 lg:hidden"
          >
            <Menu size={21} />
          </button>
        </div>
      </nav>
      <dialog
        ref={dialog}
        id="mobile-navigation"
        aria-label="Navigation menu"
        onClose={() => {
          document.body.style.overflow = "";
          menuButton.current?.setAttribute("aria-expanded", "false");
          menuButton.current?.focus();
        }}
        className="mobile-menu fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col border-0 bg-black p-6 text-white sm:p-10"
      >
        <div className="flex items-center justify-between gap-4">
          <Brand light />
          <button
            type="button"
            autoFocus
            onClick={closeMenu}
            aria-label="Close navigation menu"
            className="flex size-11 items-center justify-center rounded-full border border-white/25"
          >
            <X size={22} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col items-center justify-center gap-2 pt-8 pb-20 text-center sm:pb-28">
            {navigation.map(({ path, label }) => (
              <NavLink
                key={path}
                to={path}
                end={path === "/"}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `flex min-h-11 w-full shrink-0 items-center justify-center px-4 py-2 font-display text-lg font-medium tracking-tight sm:text-xl ${isActive ? "text-primary" : "text-white"}`
                }
              >
                {label}
              </NavLink>
            ))}
            {user?.is_admin && (
              <NavLink
                to="/admin"
                onClick={closeMenu}
                className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary/60 px-5 py-2 font-display text-sm text-primary"
              >
                <LayoutDashboard size={16} aria-hidden="true" />
                Admin dashboard
              </NavLink>
            )}
          </div>
        </div>
        <p className="pt-5 text-xs text-white/60">
          Sound. People. A feeling that stays.
        </p>
        <div className="mt-4"><ThemePicker /></div>
      </dialog>
    </header>
  );
};
export default Nav;
