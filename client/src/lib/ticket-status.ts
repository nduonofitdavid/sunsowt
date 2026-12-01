import type { AccountTicket } from "./api";

export const ticketStatuses: Record<AccountTicket["status"], string> = {
  issued: "Ready to use",
  used: "Checked in",
  revoked: "Revoked",
  expired: "Event ended",
  unavailable: "Event unavailable",
};
