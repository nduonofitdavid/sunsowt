import { clearResourceCache } from "./resource-cache";
import { isPublicEventRead } from "./public-events";

const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBase = (configuredBase || "/api/v1").replace(/\/$/, "");
const storageKey = "sunsowt.access-token";
export const sessionExpiredEvent = "sunsowt:session-expired";

let token: string | null = null;
let sessionRevision = 0;
try {
  token = sessionStorage.getItem(storageKey);
} catch {
  // A session still works in memory when browser storage is disabled.
}

export function setAccessToken(value: string | null) {
  sessionRevision += 1;
  clearResourceCache(true);
  token = value;
  try {
    if (value) sessionStorage.setItem(storageKey, value);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Do not prevent sign-in when storage is unavailable.
  }
}

export const hasAccessToken = () => Boolean(token);

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function apiResponse(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const method = (init.method || "GET").toUpperCase();
  // Published events are public. Avoid an unnecessary Authorization preflight
  // when the catalogue is served from a separate API origin.
  const publicEventRead = isPublicEventRead(path, method);
  const requestToken = publicEventRead ? null : token;
  const requestRevision = sessionRevision;
  
  if (requestToken) headers.set("Authorization", `Bearer ${requestToken}`);
  let response: Response;

  try {
    response = await fetch(`${apiBase}${path}`, {
      cache: "no-store",
      ...init,
      headers,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new ApiError(
      "We couldn’t connect. Check your connection and try again.",
      0,
    );
  }

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const body = await response.json();
      if (typeof body.detail === "string") message = body.detail;
      else if (Array.isArray(body.detail)) {
        message = body.detail
          .map((item: { loc?: string[]; msg?: string }) => {
            const field = item.loc?.filter((part) => part !== "body").join(" ");
            return `${field ? `${field}: ` : ""}${item.msg || "Invalid value"}`;
          })
          .join(". ");
      } else if (response.status === 429)
        message = "Too many requests. Please wait a moment and try again.";
    } catch {
      // A proxy may return a non-JSON error page.
    }

    if (
      response.status === 401 &&
      requestToken &&
      requestRevision === sessionRevision
    ) {
      setAccessToken(null);
      window.dispatchEvent(new Event(sessionExpiredEvent));
    }
    throw new ApiError(message, response.status);
  }
  
  const changesSession = path === "/auth/login/access-token" || path === "/auth/logout";
  if (!changesSession && !["GET", "HEAD"].includes(method)) clearResourceCache();
  return response;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiResponse(path, init);
  try {
    return await response.json();
  } catch {
    throw new ApiError(
      "The server returned an unexpected response. Please try again.",
      response.status,
    );
  }
}

export async function apiBlob(
  path: string,
  signal?: AbortSignal,
): Promise<Blob> {
  return (await apiResponse(path, { signal })).blob();
}

export function jsonBody(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Please try again.";

const moneyFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
});

export const formatMoney = (amount: number) => moneyFormatter.format(amount);
export const formatDate = (date: string) => dateFormatter.format(new Date(date));

export interface AccountUser {
  id: string;
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  image_path: string | null;
  is_admin: boolean;
}

export interface AccountStats {
  total_spent: number;
  events_attended: number;
  tickets_count: number;
  upcoming_events: number;
}

export interface LiveEvent {
  id: string;
  event_type: string;
  image_path: string;
  gallery_images: string[];
  title: string;
  description: string;
  location: string;
  start_date: string;
  end_date: string;
  is_featured_event: boolean;
  prices: { ticket_type_id: string; ticket_type_name: string; price: number }[];
}

export interface AccountTicket {
  ticket_id: string;
  transaction_id: string;
  sequence_number: number;
  event_id: string;
  event_title: string;
  event_image: string;
  location: string;
  ticket_type: string;
  ticket_count: number;
  total_price: number | null;
  date_created: string;
  start_date: string;
  end_date: string;
  status: "issued" | "used" | "revoked" | "expired" | "unavailable";
  already_used: boolean;
  revoked: boolean;
  checked_in_at: string | null;
  attendee_firstname: string | null;
  attendee_lastname: string | null;
  attendee_email: string | null;
  transaction_reference: string | null;
  recipient_claimed: boolean;
  can_assign: boolean;
  qr_url: string;
}

export interface AccountTransaction {
  transaction_id: string;
  event_id: string;
  event_title: string;
  ticket_type: string;
  ticket_count: number;
  unit_price: number;
  total_price: number;
  transaction_reference: string;
  transaction_status: number;
  created_at: string;
  completed_at: string | null;
}

export interface PaymentResult {
  transaction_id: string;
  status: "success" | "failed" | "ongoing" | "refunded" | "review_required";
  message: string;
  reference: string;
  ticket_count: number;
  tickets: { id: string }[];
}
