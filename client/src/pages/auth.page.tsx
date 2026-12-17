import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";

import { ArrowUpRight, LockKeyhole } from "lucide-react";
import gsap from "gsap";
import ScrambleTextPlugin from "gsap/ScrambleTextPlugin";

import { useAuth } from "../hooks/useAuth";
import { api, errorMessage, jsonBody } from "../lib/api";
import { feedbackError } from "../lib/ui-styles";
import Reveal from "../components/reveal.component";

gsap.registerPlugin(ScrambleTextPlugin);

export default function AuthPage({ signup = false }: { signup?: boolean }) {
  const { signIn, status, user, error: sessionError } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const candidate =
    params.get("next") || (user?.is_admin ? "/admin" : "/account");

  const next =
    candidate.startsWith("/") &&
    !candidate.startsWith("//") &&
    !Array.from(candidate).some(
      (character) => character === "\\" || character.charCodeAt(0) <= 32,
    ) &&
    !candidate.startsWith("/auth/")
      ? candidate
      : "/account";

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);

  const buttonTextRef = useRef<HTMLSpanElement>(null);

  const buttonLabel = busy
    ? "PLEASE WAIT..."
    : signup && !created
      ? "CREATE ACCOUNT"
      : "SIGN IN";

  const scrambleButton = () => {
    if (!buttonTextRef.current || busy) return;

    gsap.killTweensOf(buttonTextRef.current);

    gsap.to(buttonTextRef.current, {
      duration: 0.9,
      scrambleText: {
        text: buttonLabel,
        chars: "#*!@#$%^&*()_+-=[]{}|;:',.<>/?`~",
        speed: 0.5,
      },
      overwrite: "auto",
    });
  };

  if (status === "authenticated") {
    return <Navigate to={next} replace />;
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (busy) return;

    const data = new FormData(event.currentTarget);

    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));

    setBusy(true);
    setError("");

    try {
      if (signup && !created) {
        await api(
          "/auth/sign-up",
          jsonBody({
            firstname: String(data.get("firstname")).trim(),
            lastname: String(data.get("lastname")).trim(),
            email,
            password,
          }),
        );

        setCreated(true);
      }

      const account = await signIn(email, password);

      navigate(
        params.has("next") ? next : account.is_admin ? "/admin" : "/account",
        { replace: true },
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const inputStyles = `
    block w-full
    bg-transparent
    border-0 border-b border-white/30
    rounded-none
    px-0 py-4
    font-mono text-sm text-white
    placeholder:font-mono
    placeholder:text-[11px]
    placeholder:uppercase
    placeholder:tracking-[0.12em]
    placeholder:text-white/50
    outline-none
    focus:border-white
    focus:ring-0
    transition-colors duration-300
    disabled:opacity-50
  `;

  return (
    <section
      className="
        min-h-[85svh]
        bg-black text-white
        border-b border-white/10
        px-6 py-28
        sm:px-10
        lg:px-16
        xl:px-24
        2xl:px-32
      "
    >
      <div
        className="
          mx-auto grid w-full max-w-[1440px]
          grid-cols-1
          items-center
          gap-14
          lg:grid-cols-[1fr_0.9fr]
          lg:gap-20
          xl:gap-28
        "
      >
        {/* LEFT SECTION */}
        <Reveal immediate className="max-w-xl">
          <div className="flex flex-col">
            <p className="mb-7 font-mono text-[11px] tracking-[0.18em] text-white/50 uppercase">
              SUNSOWT / YOUR ACCOUNT
            </p>

            <h1
              className="
                monserat-bold
                text-5xl leading-[1.08]
                tracking-tight
                sm:text-6xl
                lg:text-7xl
              "
            >
              {signup ? "Good nights start here." : "Welcome back."}
            </h1>

            <p className="mt-7 max-w-md text-sm leading-7 text-white/55 sm:text-base">
              Your next night out, all in one place. Book events, keep your
              tickets close, and find your purchase history.
            </p>

            {/* SECURITY INFORMATION */}
            <div
              className="
                mt-12
                flex max-w-md items-start gap-5
                border-t border-white/15
                pt-6
              "
            >
              <LockKeyhole
                size={19}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-white/70"
                aria-hidden="true"
              />

              <div>
                <p className="font-mono text-[10px] tracking-wider text-white/80 uppercase">
                  YOUR TICKETS, SECURED
                </p>

                <p className="mt-2 text-xs leading-6 text-white/45">
                  Your ticket QR codes are available privately in your account
                  after payment is confirmed.
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        {/* RIGHT SECTION */}
        <Reveal immediate delay={0.08}>
          <div
            className="
              w-full
              border border-white/10
              bg-[#0b0b0b]
              p-6
              sm:p-9
              lg:p-10
            "
          >
            {/* FORM HEADING */}
            <div className="mb-10">
              <p className="font-mono text-[10px] tracking-[0.16em] text-white/40 uppercase">
                {signup ? "JOIN THE EXPERIENCE" : "GOOD TO SEE YOU AGAIN"}
              </p>

              <h2 className="mt-4 text-2xl font-medium tracking-tight sm:text-3xl">
                {signup ? "Create an account" : "Sign in"}
              </h2>

              <p className="mt-3 text-xs leading-6 text-white/45">
                {signup
                  ? "Create your account to keep your experiences and tickets together."
                  : "Enter your details to access your Sunsowt account."}
              </p>
            </div>

            {/* AUTH FORM */}
            <form onSubmit={submit} className="space-y-8">
              {/* FIRST AND LAST NAME */}
              {signup && (
                <div className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2">
                  <div>
                    <label htmlFor="firstname" className="sr-only">
                      First name
                    </label>

                    <input
                      id="firstname"
                      name="firstname"
                      type="text"
                      placeholder="FIRST NAME"
                      autoComplete="given-name"
                      required
                      maxLength={100}
                      disabled={busy}
                      className={inputStyles}
                    />
                  </div>

                  <div>
                    <label htmlFor="lastname" className="sr-only">
                      Last name
                    </label>

                    <input
                      id="lastname"
                      name="lastname"
                      type="text"
                      placeholder="LAST NAME"
                      autoComplete="family-name"
                      required
                      maxLength={100}
                      disabled={busy}
                      className={inputStyles}
                    />
                  </div>
                </div>
              )}

              {/* EMAIL */}
              <div>
                <label htmlFor="email" className="sr-only">
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="EMAIL ADDRESS"
                  autoComplete="email"
                  required
                  maxLength={256}
                  disabled={busy}
                  className={inputStyles}
                />
              </div>

              {/* PASSWORD */}
              <div>
                <label htmlFor="password" className="sr-only">
                  Password
                </label>

                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="PASSWORD"
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                  minLength={signup ? 12 : undefined}
                  maxLength={signup ? 72 : 128}
                  aria-describedby={signup ? "password-help" : undefined}
                  disabled={busy}
                  className={inputStyles}
                />

                {signup && (
                  <p
                    id="password-help"
                    className="mt-3 text-[11px] leading-5 text-white/40"
                  >
                    Use at least 12 characters. A unique passphrase works well.
                  </p>
                )}
              </div>

              {/* ERROR FEEDBACK */}
              {(error || sessionError) && (
                <p
                  role="alert"
                  className={`
                    ${feedbackError}
                    rounded-sm border border-red-400/20
                    bg-red-400/[0.07]
                    p-4 text-xs leading-6
                  `}
                >
                  {error || sessionError}

                  {created && " Your account was created. Sign in to continue."}
                </p>
              )}

              {/* SUBMIT BUTTON */}
              <div className="flex flex-col gap-5 pt-2">
                <button
                  type="submit"
                  disabled={busy || status === "loading"}
                  onMouseEnter={scrambleButton}
                  className="
                    group
                    inline-flex w-fit min-w-[145px]
                    min-h-[46px]
                    items-center justify-center gap-6
                    bg-white px-6 py-3
                    font-mono text-[11px] uppercase
                    tracking-wide text-black
                    transition-colors duration-300
                    hover:bg-primary hover:text-white
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  <span ref={buttonTextRef}>{buttonLabel}</span>

                  <ArrowUpRight
                    size={17}
                    strokeWidth={1.6}
                    className="
                      transition-transform duration-300
                      group-hover:translate-x-1
                      group-hover:-translate-y-1
                    "
                    aria-hidden="true"
                  />
                </button>
              </div>
            </form>

            {/* ACCOUNT SWITCH */}
            <div className="mt-10 border-t border-white/10 pt-6">
              <p className="text-xs text-white/45">
                {signup ? "Already have an account?" : "New to Sunsowt?"}{" "}
                <Link
                  to={`${
                    signup ? "/auth/login" : "/auth/sign-up"
                  }?next=${encodeURIComponent(next)}`}
                  className="
                    font-medium text-white
                    underline underline-offset-4
                    decoration-white/40
                    transition-colors duration-200
                    hover:decoration-white
                  "
                >
                  {signup ? "Sign in" : "Create an account"}
                </Link>
              </p>

              {!signup && (
                <p className="mt-5 text-xs">
                  <Link
                    to="/auth/forgot-password"
                    className="
                      text-white/45
                      underline underline-offset-4
                      decoration-white/20
                      transition-colors duration-200
                      hover:text-white
                      hover:decoration-white
                    "
                  >
                    Forgot your password?
                  </Link>
                </p>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
