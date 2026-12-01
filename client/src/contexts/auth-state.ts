import { createContext } from "react";
import type { AccountUser } from "../lib/api";

export type AuthStatus =
  | "loading"
  | "authenticated"
  | "anonymous"
  | "unavailable";
export interface AuthContextValue {
  user: AccountUser | null;
  status: AuthStatus;
  error: string;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  signIn: (email: string, password: string) => Promise<AccountUser>;
  signOut: () => Promise<void>;
  updateProfile: (form: FormData) => Promise<AccountUser>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
