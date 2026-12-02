import { api, jsonBody } from "./api";

export interface AdminEvent {
  id: string;
  event_type: string;
  title: string;
  description: string;
  image_path: string;
  gallery_images: string[];
  location: string;
  start_date: string;
  end_date: string;
  created_at: string;
  ticket_count: number;
  is_active: boolean;
  is_featured_event: boolean;
  prices: { ticket_type_id: string; ticket_type_name: string; price: number }[];
}

export interface AdminCustomer {
  id: string;
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  is_admin: boolean;
  is_disabled: boolean;
  date_created: string;
}

export interface AdminTransaction {
  id: string;
  event_id: string;
  event_title: string;
  email: string;
  buyer_firstname: string;
  buyer_lastname: string;
  ticket_type: string;
  ticket_count: number;
  unit_price: number;
  total_price: number;
  transaction_reference: string;
  transaction_status: number;
  created_at: string;
  completed_at: string | null;
  review_reason: string | null;
}

export type TicketStatus =
  | "issued"
  | "used"
  | "revoked"
  | "expired"
  | "unavailable";

export interface AdminTicket {
  id: string;
  event_id: string;
  event_title: string;
  event_start_date: string;
  attendee_name: string;
  attendee_email: string | null;
  ticket_type: string;
  transaction_reference: string;
  status: TicketStatus;
  payment_successful: boolean;
  checked_in_at: string | null;
}

export interface TicketPreview {
  id: string;
  delivery_version: number;
  event_id: string;
  event_title: string;
  event_start_date: string;
  event_end_date: string;
  location: string;
  ticket_type: string;
  attendee_firstname: string | null;
  attendee_lastname: string | null;
  attendee_email: string | null;
  already_used: boolean;
  revoked: boolean;
  checked_in_at: string | null;
  is_event_active: boolean;
  is_payment_successful: boolean;
}

export interface ActivityRecord {
  id: string;
  event_id: string;
  event_title: string;
  action: string;
  description: string;
  performed_at: string;
  actor_name: string | null;
}

export interface AdminOverview {
  currency: string;
  revenue: number;
  successful_orders: number;
  total_events: number;
  active_events: number;
  upcoming_events: number;
  total_users: number;
  active_users: number;
  total_tickets: number;
  checked_in_tickets: number;
  pending_notifications: number;
  failed_notifications: number;
  review_required_orders: number;
  recent_transactions: {
    id: string;
    event_title: string;
    buyer_email: string;
    total_price: number;
    ticket_count: number;
    status: number;
    created_at: string;
  }[];
  upcoming: {
    id: string;
    title: string;
    start_date: string;
    end_date: string;
    location: string;
    is_active: boolean;
    ticket_count: number;
    sold_tickets: number;
    checked_in_tickets: number;
  }[];
  activity: ActivityRecord[];
}

export interface EmailNotification {
  id: string;
  to_email: string;
  subject: string;
  template_name: string;
  created_at: string;
  available_at: string;
  sent_at: string | null;
  attempts: number;
  state: "pending" | "failed" | "sent";
}

export interface EventCategory {
  id: string;
  name: string;
}
export interface TicketCategory extends EventCategory {
  title: string;
}

export const transactionStates: Record<number, string> = {
  1: "Pending",
  2: "Failed",
  3: "Paid",
  4: "Refunded",
  5: "Needs review",
};

export function adminQuery(
  path: string,
  values: Record<string, string | number | undefined>,
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && String(value).trim())
      query.set(key, String(value));
  }
  return `/admin/${path}${query.size ? `?${query}` : ""}`;
}

export function adminMutation<T = { message?: string; detail?: string }>(
  path: string,
  body?: unknown,
  method = "POST",
) {
  return api<T>(
    `/admin/${path}`,
    body === undefined ? { method } : { ...jsonBody(body), method },
  );
}
