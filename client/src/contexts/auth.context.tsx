import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  api,
  errorMessage,
  hasAccessToken,
  sessionExpiredEvent,
  setAccessToken,
} from "../lib/api";
import type { AccountUser } from "../lib/api";

type AuthStatus = "loading" | "authenticated" | "anonymous" | "unavailable";
interface AuthContextValue {
  user: AccountUser | null;
  status: AuthStatus;
  error: string;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(
    hasAccessToken() ? "loading" : "anonymous",
  );
  const [error, setError] = useState("");
  const operation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++operation.current;
    if (!hasAccessToken()) {
      setUser(null);
      setStatus("anonymous");
      return;
    }
    setStatus("loading");
    setError("");
    try {
      const account = await api<AccountUser>("/users/me");
      if (current !== operation.current) return;
      setUser(account);
      setStatus("authenticated");
    } catch (error) {
      if (current !== operation.current) return;
      setUser(null);
      setError(errorMessage(error));
      setStatus(hasAccessToken() ? "unavailable" : "anonymous");
    }
  }, []);

  useEffect(() => {
    void refresh();
    const expired = () => {
      operation.current += 1;
      setUser(null);
      setStatus("anonymous");
      setError("Your session expired. Please sign in again.");
    };
    window.addEventListener(sessionExpiredEvent, expired);
    return () => {
      operation.current += 1;
      window.removeEventListener(sessionExpiredEvent, expired);
    };
  }, [refresh]);

  const signIn = async (email: string, password: string) => {
    const current = ++operation.current;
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
    try {
      const account = await api<AccountUser>("/users/me");
      if (current !== operation.current)
        throw new Error("Your session changed. Please try signing in again.");
      setUser(account);
      setError("");
      setStatus("authenticated");
    } catch (error) {
      if (current === operation.current) {
        setAccessToken(null);
        setUser(null);
        setStatus("anonymous");
      }
      throw error;
    }
  };

  const signOut = async () => {
    const current = ++operation.current;
    let revocationFailed = false;
    try {
      await api("/auth/logout", { method: "POST" });
    } catch (error) {
      revocationFailed = true;
      throw error;
    } finally {
      if (current === operation.current) {
        setAccessToken(null);
        setUser(null);
        setStatus("anonymous");
        setError(
          revocationFailed
            ? "You’re signed out on this device. We couldn’t confirm sign-out on other devices."
            : "",
        );
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, status, error, refresh, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth requires AuthProvider");
  return context;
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
