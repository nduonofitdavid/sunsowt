import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { AuthContext, type AuthRefreshOptions, type AuthStatus } from "./auth-state";
import { useAuth } from "../hooks/useAuth";
import { api, errorMessage, hasAccessToken, sessionExpiredEvent, setAccessToken } from "../lib/api";
import type { AccountUser } from "../lib/api";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(
    hasAccessToken() ? "loading" : "anonymous",
  );
  const [error, setError] = useState("");
  const operation = useRef(0);
  const profileSaving = useRef(false);
  const authAction = useRef<"sign-in" | "sign-out" | null>(null);
  const lastValidated = useRef(0);
  const [validatedAt, setValidatedAt] = useState(0);
  const refreshRequest = useRef<{ operation: number; controller: AbortController; promise: Promise<void> } | null>(null);
  const cancelRefresh = useCallback(() => {
    refreshRequest.current?.controller.abort();
    refreshRequest.current = null;
  }, []);
  const refresh = useCallback((options?: AuthRefreshOptions) => {
    if (profileSaving.current || authAction.current) return Promise.resolve();
    if (!hasAccessToken()) {
      operation.current += 1;
      cancelRefresh();
      lastValidated.current = 0;
      setValidatedAt(0);
      setUser(null);
      setStatus("anonymous");
      setError("");
      return Promise.resolve();
    }
    if (options?.maxAge && lastValidated.current > 0 && Date.now() - lastValidated.current < options.maxAge) return Promise.resolve();
    if (!options?.silent) setStatus("loading");
    if (refreshRequest.current?.operation === operation.current) return refreshRequest.current.promise;
    const current = ++operation.current;
    const controller = new AbortController();
    setError("");
    const promise = api<AccountUser>("/users/me", { signal: controller.signal })
      .then((account) => {
        if (controller.signal.aborted || current !== operation.current) return;
        setUser(account);
        setStatus("authenticated");
        lastValidated.current = Date.now();
        setValidatedAt(lastValidated.current);
      })
      .catch((error) => {
        if (controller.signal.aborted || current !== operation.current) return;
        lastValidated.current = 0;
        setValidatedAt(0);
        setUser(null);
        setError(errorMessage(error));
        setStatus(hasAccessToken() ? "unavailable" : "anonymous");
      })
      .finally(() => {
        if (refreshRequest.current?.operation === current) refreshRequest.current = null;
      });
    refreshRequest.current = { operation: current, controller, promise };
    return promise;
  }, [cancelRefresh]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active && hasAccessToken()) void refresh({ silent: true });
    });
    const expired = () => {
      operation.current += 1;
      cancelRefresh();
      lastValidated.current = 0;
      setValidatedAt(0);
      setUser(null);
      setStatus("anonymous");
      setError("Your session expired. Please sign in again.");
    };
    window.addEventListener(sessionExpiredEvent, expired);
    return () => {
      active = false;
      operation.current += 1;
      cancelRefresh();
      window.removeEventListener(sessionExpiredEvent, expired);
    };
  }, [cancelRefresh, refresh]);

  useEffect(() => {
    const revalidate = () => {
      if (
        document.visibilityState === "visible" &&
        hasAccessToken() &&
        !profileSaving.current &&
        !authAction.current
      ) {
        void refresh({ silent: true, maxAge: 30_000 });
      }
    };
    window.addEventListener("focus", revalidate);
    document.addEventListener("visibilitychange", revalidate);
    return () => {
      window.removeEventListener("focus", revalidate);
      document.removeEventListener("visibilitychange", revalidate);
    };
  }, [refresh]);

  const signIn = async (email: string, password: string) => {
    if (authAction.current)
      throw new Error(
        "An account request is still in progress. Please try again shortly.",
      );
    authAction.current = "sign-in";
    const current = ++operation.current;
    cancelRefresh();
    try {
      const body = new URLSearchParams({
        username: email.trim().toLowerCase(),
        password,
      });
      const result = await api<{ access_token: string }>(
        "/auth/login/access-token",
        { method: "POST", body },
      );
      if (current !== operation.current)
        throw new Error("Your session changed. Please try signing in again.");
      setAccessToken(result.access_token);
      const account = await api<AccountUser>("/users/me");
      if (current !== operation.current)
        throw new Error("Your session changed. Please try signing in again.");
      setUser(account);
      setError("");
      setStatus("authenticated");
      lastValidated.current = Date.now();
      setValidatedAt(lastValidated.current);
      return account;
    } catch (error) {
      if (current === operation.current) {
        setAccessToken(null);
        lastValidated.current = 0;
        setValidatedAt(0);
        setUser(null);
        setStatus("anonymous");
      }
      throw error;
    } finally {
      if (authAction.current === "sign-in") authAction.current = null;
    }
  };

  const updateProfile = async (form: FormData) => {
    if (authAction.current)
      throw new Error("Your session is changing. Please try again shortly.");
    if (profileSaving.current)
      throw new Error("Your profile is already being saved.");
    profileSaving.current = true;
    const current = ++operation.current;
    cancelRefresh();
    try {
      const account = await api<AccountUser>("/users/edit-profile", {
        method: "PUT",
        body: form,
      });
      if (current !== operation.current)
        throw new Error(
          "Your session changed. Sign in to see your updated profile.",
        );
      setUser(account);
      setStatus("authenticated");
      setError("");
      lastValidated.current = Date.now();
      setValidatedAt(lastValidated.current);
      return account;
    } finally {
      profileSaving.current = false;
    }
  };

  const signOut = async () => {
    if (authAction.current === "sign-out") return;
    authAction.current = "sign-out";
    const current = ++operation.current;
    cancelRefresh();
    lastValidated.current = 0;
    setValidatedAt(0);
    // Capture the authenticated request before clearing this device immediately.
    const revocation = api("/auth/logout", { method: "POST" });
    setAccessToken(null);
    setUser(null);
    setStatus("anonymous");
    setError("");
    try {
      await revocation;
    } catch (error) {
      if (current === operation.current)
        setError(
          "You’re signed out on this device. We couldn’t confirm sign-out on other devices.",
        );
      throw error;
    } finally {
      authAction.current = null;
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, status, error, validatedAt, refresh, signIn, signOut, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function RequireAccount({ children }: { children: ReactNode }) {
  const { status, error, refresh } = useAuth();
  const location = useLocation();
  if (status === "loading")
    return (
      <div className="page-shell section-space" role="status">
        Opening your account…
      </div>
    );
  if (status === "unavailable")
    return (
      <div className="page-shell section-space">
        <h1 className="section-heading">We couldn’t open your account.</h1>
        <p role="alert" className="muted mt-4 text-sm">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="button-primary mt-6"
        >
          Try again
        </button>
      </div>
    );
  if (status === "anonymous")
    return (
      <Navigate
        to={`/auth/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  return children;
}

function AdministratorAccess({ children }: { children: ReactNode }) {
  const { user, validatedAt, refresh } = useAuth();
  const [checking, setChecking] = useState(() => Date.now() - validatedAt >= 30_000);
  useEffect(() => {
    let active = true;
    void refresh({ silent: true, maxAge: 30_000 }).finally(() => {
      if (active) setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [refresh]);
  if (checking)
    return (
      <div className="page-shell section-space" role="status">
        Checking administrator access…
      </div>
    );
  if (!user?.is_admin) {
    return (
      <section className="page-shell section-space min-h-screen">
        <p className="eyebrow mb-4">Sunsowt operations</p>
        <h1 className="section-heading">Administrator access required.</h1>
        <p className="muted mt-4 text-sm">
          Your account does not have access to this area.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/account" className="button-primary">
            Back to my account
          </Link>
          <button
            type="button"
            onClick={() => void refresh()}
            className="button-secondary"
          >
            Refresh permissions
          </button>
        </div>
      </section>
    );
  }
  return children;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  return (
    <RequireAccount>
      <AdministratorAccess>{children}</AdministratorAccess>
    </RequireAccount>
  );
}
