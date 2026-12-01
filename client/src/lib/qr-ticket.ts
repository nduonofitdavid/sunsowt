const ticketId = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const idPattern = new RegExp(`^${ticketId}$`, "i");
const verificationPath = new RegExp(`^/tickets/verify/(${ticketId})/?$`, "i");

export function readTicketId(value: string, origin: string): string | null {
  const input = value.trim();
  if (idPattern.test(input)) return input.toLowerCase();
  if (input.length > 2048) return null;
  try {
    const url = new URL(input, origin);
    if (url.origin !== origin || url.username || url.password || url.search || url.hash) return null;
    return url.pathname.match(verificationPath)?.[1].toLowerCase() || null;
  } catch {
    return null;
  }
}
