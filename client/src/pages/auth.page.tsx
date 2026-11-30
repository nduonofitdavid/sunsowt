import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { useAuth } from "../contexts/auth.context";
import { api, errorMessage, jsonBody } from "../lib/api";

export default function AuthPage({ signup = false }: { signup?: boolean }) {
  const { signIn, status, error: sessionError } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const candidate = params.get("next") || "/account";
  const next =
    candidate.startsWith("/") &&
    !candidate.startsWith("//") &&
    !candidate.includes("\\") &&
    !candidate.startsWith("/auth/")
      ? candidate
      : "/account";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  if (status === "authenticated") return <Navigate to={next} replace />;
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
      await signIn(email, password);
      navigate(next, { replace: true });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="page-shell section-space grid gap-10 lg:grid-cols-2 lg:gap-24">
      <div className="max-w-md">
        <p className="eyebrow mb-5">Your Sunsowt account</p>
        <h1 className="display-heading">
          {signup ? "Good nights start here." : "Welcome back."}
        </h1>
        <p className="muted mt-5 text-sm">
          Your next night out, all in one place. Book events, keep your tickets
          close, and find your purchase history.
        </p>
        <div className="mt-8 flex items-start gap-3 rounded-2xl bg-white/60 p-5 text-xs leading-6">
          <LockKeyhole
            size={20}
            className="mt-0.5 shrink-0 text-deep-primary"
            aria-hidden="true"
          />
          <p>
            Your ticket QR codes are available privately in your account after
            payment is confirmed.
          </p>
        </div>
      </div>
      <div className="rounded-3xl bg-white p-6 sm:p-9">
        <h2 className="text-2xl">{signup ? "Create an account" : "Sign in"}</h2>
        <form onSubmit={submit} className="mt-7 space-y-5">
          {signup && (
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block font-display text-sm">
                First name
                <input
                  name="firstname"
                  autoComplete="given-name"
                  required
                  maxLength={100}
                  className="field-input mt-2"
                />
              </label>
              <label className="block font-display text-sm">
                Last name
                <input
                  name="lastname"
                  autoComplete="family-name"
                  required
                  maxLength={100}
                  className="field-input mt-2"
                />
              </label>
            </div>
          )}
          <label className="block font-display text-sm">
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={256}
              className="field-input mt-2"
            />
          </label>
          <label className="block font-display text-sm">
            Password
            <input
              name="password"
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              required
              minLength={signup ? 12 : undefined}
              maxLength={signup ? 72 : 128}
              aria-describedby={signup ? "password-help" : undefined}
              className="field-input mt-2"
            />
          </label>
          {signup && (
            <p id="password-help" className="muted text-xs">
              Use at least 12 characters. The maximum is 72 UTF-8 bytes; a long,
              unique passphrase works well.
            </p>
          )}
          {(error || sessionError) && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-4 text-sm leading-6 text-red-800"
            >
              {error || sessionError}
              {created && " Your account was created. Sign in to continue."}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || status === "loading"}
            className="button-primary w-full disabled:opacity-60"
          >
            {busy
              ? "Please wait…"
              : signup && !created
                ? "Create account"
                : "Sign in"}
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </form>
        <p className="muted mt-6 text-center text-xs">
          {signup ? "Already have an account?" : "New to Sunsowt?"}{" "}
          <Link
            to={`${signup ? "/auth/login" : "/auth/sign-up"}?next=${encodeURIComponent(next)}`}
            className="font-display font-semibold text-deep-primary underline underline-offset-4"
          >
            {signup ? "Sign in" : "Create an account"}
          </Link>
        </p>
        {!signup && (
          <p className="muted mt-5 text-xs">
            Password recovery by email is not available yet.{" "}
            <Link
              to="/contact-us"
              className="text-deep-primary underline underline-offset-4"
            >
              Contact us for help.
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
