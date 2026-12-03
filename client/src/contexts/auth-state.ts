import { createContext } from "react";
import type { AccountUser } from "../lib/api";

export type AuthStatus =
  | "loading"
  | "authenticated"
  | "anonymous"
  | "unavailable";
export interface AuthRefreshOptions {
  silent?: boolean;
  maxAge?: number;
}

export interface AuthContextValue {
  user: AccountUser | null;
  status: AuthStatus;
  error: string;
  validatedAt: number;
  refresh: (options?: AuthRefreshOptions) => Promise<void>;
  signIn: (email: string, password: string) => Promise<AccountUser>;
  signOut: () => Promise<void>;
  updateProfile: (form: FormData) => Promise<AccountUser>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
