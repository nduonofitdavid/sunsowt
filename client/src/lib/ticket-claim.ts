const storageKey = "sunsowt.pending-ticket-claim";
const retention = 20 * 60 * 1000;
let pending: { token: string; expires: number } | null = null;

export function clearTicketClaim(expectedToken?: string) {
  if (expectedToken && pending?.token !== expectedToken) return;
  pending = null;
  try { sessionStorage.removeItem(storageKey); } catch { /* The in-memory copy is still cleared. */ }
}

export function captureTicketClaim() {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const token = fragment.get("token");
  if (token !== null) {
    // Keep the signed invitation out of subsequent URLs, auth queries and referrers.
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    clearTicketClaim();
    if (token.length > 0 && token.length <= 4096) {
      pending = { token, expires: Date.now() + retention };
      try { sessionStorage.setItem(storageKey, JSON.stringify(pending)); } catch { /* SPA auth can continue with the in-memory copy. */ }
    }
  }
  if (!pending) {
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      if (stored && typeof stored === "object" && "token" in stored && "expires" in stored && typeof stored.token === "string" && typeof stored.expires === "number" && stored.token.length <= 4096) pending = { token: stored.token, expires: stored.expires };
    } catch { clearTicketClaim(); }
  }
  if (!pending || pending.expires <= Date.now()) { clearTicketClaim(); return ""; }
  return pending.token;
}
