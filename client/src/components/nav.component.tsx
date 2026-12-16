import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Brand from "./brand.component";
import ProfileMenu from "./profilemenu.component";
import { ThemePicker } from "./themepicker.component";

const navigation = [
  { path: "/", label: "Home" },
  { path: "/events", label: "Events" },
  { path: "/about", label: "About Us" },
  { path: "/contact-us", label: "Contact" },
];

const Nav = () => {
  const dialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  const navBar = useRef<HTMLElement>(null);
  const desktopLinks = useRef<HTMLDivElement>(null);
  const themePicker = useRef<HTMLSpanElement>(null);
  const profileMenu = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const nav = navBar.current;
    if (!nav) return;

    let lastScrollY = window.scrollY;
    let isCompact = false;

    const getExpandedHeight = () => {
      const previousHeight = nav.style.height;

      // Read the original responsive height from CSS.
      nav.style.height = "";
      const height = window.getComputedStyle(nav).height;
      nav.style.height = previousHeight;

      return height;
    };

    const getExpandedWidth = () => {
      const previousWidth = nav.style.width;
      nav.style.width = "";
      const width = window.getComputedStyle(nav).width;
      nav.style.width = previousWidth;
      return width;
    }

    const getCompactDimensions = () => {
      const viewportWidth = window.innerWidth;

      const desiredWidth =
        viewportWidth >= 1024 ? 380 : viewportWidth >= 640 ? 320 : 272;

      const availableWidth = nav.parentElement?.clientWidth || viewportWidth;

      return {
        width: `${Math.min(desiredWidth, availableWidth)}px`,
        height: viewportWidth >= 1024 ? 58 : 52,
      };
    };

    const animateElement = (element: HTMLElement | null, visible: boolean) => {
      if (!element) return;

      gsap.killTweensOf(element);

      if (visible) {
        gsap.set(element, { clearProps: "display" });

        gsap.fromTo(
          element,
          { autoAlpha: 0, y: -8 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.3,
            ease: "power2.out",
            overwrite: true,
          },
        );
      } else {
        gsap.to(element, {
          autoAlpha: 0,
          y: -8,
          duration: 0.22,
          ease: "power2.in",
          overwrite: true,
          onComplete: () => {
            gsap.set(element, { display: "none" });
          },
        });
      }
    };

    const setCompact = (compact: boolean, force = false) => {
      if (isCompact === compact && !force) return;

      isCompact = compact;

      gsap.killTweensOf(nav);

      const elements = [
        desktopLinks.current,
        themePicker.current,
        menuButton.current,
      ];

      if (compact) {
        // Hide navigation elements while the navbar contracts.
        animateElement(desktopLinks.current, false);
        animateElement(themePicker.current, false);
        animateElement(menuButton.current, false);

        const dimensions = getCompactDimensions();

        gsap.to(nav, {
          width: dimensions.width,
          height: dimensions.height,
          duration: 0.5,
          ease: "power3.inOut",
          overwrite: true,
        });
      } else {
        // Keep elements out of the layout during expansion.
        elements.forEach((element) => {
          if (!element) return;

          gsap.killTweensOf(element);

          gsap.set(element, {
            display: "none",
            autoAlpha: 0,
            y: -8,
          });
        });

        gsap.to(nav, {
          width: getExpandedWidth(),
          height: getExpandedHeight(),
          duration: 0.5,
          ease: "power3.inOut",
          overwrite: true,

          onComplete: () => {
            if (isCompact) return;

            gsap.set(nav, {
              clearProps: "width,height",
            });

            // Capture ProfileMenu's current position.
            const profile = profileMenu.current;
            const previousLeft = profile?.getBoundingClientRect().left;

            // Restore hidden elements to the flex layout.
            elements.forEach((element) => {
              if (!element) return;

              gsap.set(element, {
                clearProps: "display",
              });
            });

            if (profile && previousLeft !== undefined) {
              // Calculate its new position after the hamburger
              // and other navigation elements have entered the layout.
              const nextLeft = profile.getBoundingClientRect().left;

              // Start from its previous visual position.
              const offset = previousLeft - nextLeft;

              gsap.set(profile, {
                x: offset,
              });

              // Smoothly move ProfileMenu into its new position.
              gsap.to(profile, {
                x: 0,
                duration: 0.4,
                ease: "power3.out",
                overwrite: true,
                onComplete: () => {
                  gsap.set(profile, {
                    clearProps: "transform",
                  });
                },
              });
            }

            // Fade in the navigation elements.
            elements.forEach((element) => {
              if (!element) return;

              gsap.fromTo(
                element,
                {
                  autoAlpha: 0,
                  y: -8,
                },
                {
                  autoAlpha: 1,
                  y: 0,
                  duration: 0.3,
                  ease: "power2.out",
                  overwrite: true,
                },
              );
            });
          },
        });
      }
    };

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 40) {
        setCompact(false);
      } else if (currentScrollY > lastScrollY + 2) {
        setCompact(true);
      } else if (currentScrollY < lastScrollY - 2) {
        setCompact(false);
      }

      lastScrollY = currentScrollY;
    };

    const handleResize = () => {
      if (isCompact) {
        setCompact(true, true);
      } else {
        gsap.killTweensOf(nav);
        gsap.set(nav, { clearProps: "width,height" });
      }
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);

      gsap.killTweensOf([
        nav,
        desktopLinks.current,
        themePicker.current,
        menuButton.current,
      ]);
    };
  }, []);

  const openMenu = () => {
    dialog.current?.showModal();
    document.body.style.overflow = "hidden";
    menuButton.current?.setAttribute("aria-expanded", "true");
  };

  return (
    <header className="fixed inset-x-[var(--nav-inset)] top-[var(--nav-inset)] z-50 mx-auto max-w-[1360px] text-white [--focus-color:var(--color-primary)]">
      <nav
        ref={navBar}
        aria-label="Main navigation"
        className="mx-auto flex lg:w-[800px] h-[var(--nav-height)] items-center justify-between gap-3 rounded-full border border-white/15 bg-black/35 px-3 shadow-lg shadow-black/15 backdrop-blur-2xl supports-[backdrop-filter]:bg-black/30 sm:gap-5 sm:px-6 lg:px-8"
      >
        <Brand light />

        <div
          ref={desktopLinks}
          className="hidden items-center gap-5 lg:flex xl:gap-7"
        >
          {navigation.map(({ path, label }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              className={({ isActive }) =>
                `relative py-3 font-display text-[13px] font-medium transition-colors hover:text-primary ${isActive ? "text-primary after:absolute after:bottom-1 after:left-1/2 after:h-px after:w-3 after:-translate-x-1/2 after:rounded-full after:bg-primary" : "text-white/75"}`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span ref={themePicker} className="hidden sm:inline-flex">
            <ThemePicker compact inverted />
          </span>

          <div ref={profileMenu} className="flex shrink-0 items-center">
            <ProfileMenu />
          </div>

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
        className="mobile-menu fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col border-0 bg-black p-6 text-white [--focus-color:var(--color-primary)] sm:p-10"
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
                  `flex min-h-11 w-full shrink-0 items-center justify-center px-4 py-2 font-display text-lg font-medium tracking-tight sm:text-xl ${isActive ? "text-primary" : "text-white/75"}`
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

        <div className="mt-4">
          <ThemePicker />
        </div>
      </dialog>
    </header>
  );
};

export default Nav;
