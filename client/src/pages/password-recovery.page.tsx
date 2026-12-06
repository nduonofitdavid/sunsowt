import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, Mail } from "lucide-react";
import { api, errorMessage, jsonBody, setAccessToken } from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import { cardSurface, feedbackError, feedbackSuccess } from "../lib/ui-styles";
import Reveal from "../components/reveal.component";

export default function PasswordRecoveryPage() {
  const { refresh } = useAuth();
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get("token") || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (params.has("token")) {
      const remaining = new URLSearchParams(params);
      remaining.delete("token");
      setParams(remaining, { replace: true });
    }
  }, [params, setParams]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    if (token && password !== String(form.get("confirmation"))) {
      setError("Your passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api<{ detail: string }>(
        token ? "/auth/setup-password" : "/auth/reset-password",
        jsonBody(
          token
            ? { token, password }
            : { email: String(form.get("email")).trim() },
        ),
      );
      if (token) {
        setAccessToken(null);
        await refresh();
      }
      setMessage(
        result.detail ||
          (token
            ? "Your password has been updated. Sign in with your new password."
            : "If an eligible account exists, a password reset link will be emailed."),
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="page-shell section-space">
      <div className={`${cardSurface} mx-auto max-w-lg rounded-3xl p-6 sm:p-10`}>
        <Reveal immediate>
          <p className="eyebrow mb-5">Your Sunsowt account</p>
          <h1 className="section-heading">
            {token ? "A fresh start." : "Forgot your password?"}
          </h1>
          <p className="muted mt-4 text-sm leading-7">
            {token
              ? "Choose a new, unique password. This link can be used once."
              : "Enter your account email and we’ll send you a link to reset your password."}
          </p>
        </Reveal>
        {message ? (
          <div
            role="status"
            className={`${feedbackSuccess} mt-7 rounded-2xl border p-5 text-sm leading-7`}
          >
            <CheckCircle2 size={22} className="mb-3" aria-hidden="true" />
            {message}
          </div>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-5">
            {token ? (
              <>
                <label className="block font-display text-sm">
                  New password
                  <input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={72}
                    className="field-input mt-2"
                    aria-describedby="reset-password-help"
                  />
                </label>
                <label className="block font-display text-sm">
                  Confirm new password
                  <input
                    name="confirmation"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={72}
                    className="field-input mt-2"
                  />
                </label>
                <p id="reset-password-help" className="muted text-xs leading-6">
                  Use at least 12 characters and no more than 72 UTF-8 bytes.
                </p>
              </>
            ) : (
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
            )}
            {error && (
              <p
                role="alert"
                className={`${feedbackError} rounded-xl border p-4 text-sm leading-6`}
              >
                {error}
              </p>
            )}
            <button
              disabled={busy}
              type="submit"
              className="button-primary w-full disabled:opacity-60"
            >
              {busy
                ? "Please wait…"
                : token
                  ? "Update password"
                  : "Send reset link"}
              {token ? (
                <ArrowUpRight size={17} aria-hidden="true" />
              ) : (
                <Mail size={17} aria-hidden="true" />
              )}
            </button>
          </form>
        )}
        <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-xs">
          <Link
            to="/auth/login"
            className="text-deep-primary underline underline-offset-4"
          >
            Back to sign in
          </Link>
          {token && (
            <Link
              to="/auth/forgot-password"
              className="text-deep-primary underline underline-offset-4"
            >
              Request a new link
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
