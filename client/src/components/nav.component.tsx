import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import GetTicketBtn from "./getticketsbtn.component";
import { createPortal } from "react-dom";
import useGeneral from "../hooks/useGeneral";

const Nav = () => {
  const [showNavColor, setShowNavColor] = useState<boolean>(false);
  const { isMenuOpen, setIsMenuOpen } = useGeneral();
  const navigate = useNavigate();
  useEffect(() => {
    const handleScroll = () => {
      setShowNavColor(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isMenuOpen]);

  const navBgClass = showNavColor
    ? "bg-black/30 backdrop-blur-lg border-b border-white/10"
    : "bg-black/5 backdrop-blur-0 border-b border-transparent";

  return (
    <nav
      className={`${navBgClass} fixed top-0 left-0 w-full h-[62px] px-8 md:px-20 z-70 text-white flex items-center justify-between lg:justify-evenly transition-all duration-300`}
    >
      <div className="logo-sec">
        <div
          onClick={() => {
            navigate("/");
            window.scrollTo(0, 0);
          }}
        >
          <img src={assets.sunWhiteScale} alt="" className="h-[30px]" />
        </div>
      </div>
      <div className="hidden lg:flex nav-links text-white font-bold gap-10">
        {["/", "/events", "/about", "/collaborate", "/contact-us"].map(
          (link, index) => {
            let label = link.replace("/", "");
            if (label === "") {
              label = "home";
            } else if (label === "contact-us") {
              label = "contact us";
            } else {
              label = label;
            }

            return (
              <NavLink to={link} key={index}>
                {({ isActive }) => (
                  <span
                    className={
                      isActive
                        ? "underline decoration-primary decoration-2"
                        : ""
                    }
                  >
                    {label}
                  </span>
                )}
              </NavLink>
            );
          },
        )}
      </div>
      <div className="hidden lg:block ticket-btn">
        <GetTicketBtn />
      </div>

      {/* mobile button stuff click to show navlinks */}
      <button
        className="lg:hidden flex flex-col gap-1.5 z-50"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label="Toggle menu"
      >
        <span
          className={`block w-6 h-0.5 bg-white transition-transform ${isMenuOpen ? "rotate-45 translate-y-2" : ""}`}
        ></span>
        <span
          className={`block w-6 h-0.5 bg-white transition-opacity ${isMenuOpen ? "opacity-0" : ""}`}
        ></span>
        <span
          className={`block w-6 h-0.5 bg-white transition-transform ${isMenuOpen ? "-rotate-45 -translate-y-2" : ""}`}
        ></span>
      </button>

      {/* mobile navlink section */}
      {createPortal(
        <div
          className={`fixed inset-0 z-60 bg-black text-white flex flex-col items-center justify-center gap-6 py-8 lg:hidden transition-all duration-300 ease-in-out ${
            isMenuOpen
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-4 pointer-events-none"
          }`}
        >
          {["/", "/events", "/about", "/collaborate", "/contact-us"].map(
            (path, index) => {
              let label = path.replace("/", "");
              label === "" ? (label = "home") : label;
              if (label === "") {
                label = "home";
              } else if (label === "contact-us") {
                label = "contact us";
              } else {
                label = label;
              }
              return (
                <NavLink
                  key={index}
                  to={path}
                  className={({ isActive }) =>
                    `text-lg font-medium ${
                      isActive
                        ? "underline decoration-primary decoration-2"
                        : ""
                    }`
                  }
                  onClick={() => setIsMenuOpen(false)}
                >
                  {label}
                </NavLink>
              );
            },
          )}
          <div className="w-full flex justify-center mt-2">
            <GetTicketBtn />
          </div>
        </div>,
        document.body,
      )}
    </nav>
  );
};

export default Nav;
