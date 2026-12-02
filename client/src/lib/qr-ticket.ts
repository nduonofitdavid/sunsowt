const ticketId = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const idPattern = new RegExp(`^${ticketId}$`, "i");
const verificationPath = new RegExp(`^/tickets/verify/(${ticketId})/?$`, "i");

export interface TicketReference { id: string; version: number | null; signature: string | null }

export function readTicketVersion(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const version = Number(value);
  return Number.isSafeInteger(version) && version <= 2147483647 ? version : null;
}

export function readTicketReference(value: string, origin: string, allowManual = false): TicketReference | null {
  const input = value.trim();
  if (idPattern.test(input)) return allowManual ? { id: input.toLowerCase(), version: null, signature: null } : null;
  if (input.length > 2048) return null;
  try {
    const url = new URL(input, origin);
    if (url.origin !== origin || url.username || url.password || url.hash) return null;
    if (Array.from(url.searchParams.keys()).some((key) => key !== "v" && key !== "sig") || url.searchParams.getAll("v").length > 1 || url.searchParams.getAll("sig").length > 1) return null;
    const id = url.pathname.match(verificationPath)?.[1].toLowerCase();
    const version = url.searchParams.has("v") ? readTicketVersion(url.searchParams.get("v")) : 0;
    const signature = url.searchParams.get("sig");
    if (signature !== null && !/^[0-9a-f]{64}$/.test(signature)) return null;
    return id && version !== null && (version === 0 || signature) ? { id, version, signature } : null;
  } catch {
    return null;
  }
}
