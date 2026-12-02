import type { AccountTicket } from "./api";

export interface TicketOrderSummary {
  id: string;
  event_id: string;
  event_title: string;
  event_image: string;
  location: string;
  start_date: string;
  end_date: string;
  ticket_type: string;
  ticket_count: number;
  available_count: number;
  used_count: number;
  revoked_count: number;
  assigned_count: number;
  claimed_count: number;
  total_price: number | null;
  transaction_reference: string | null;
  date_created: string;
  is_buyer: boolean;
}

export interface TicketOrderPage { count: number; offset: number; limit: number; orders: TicketOrderSummary[] }
export interface TicketOrder extends TicketOrderSummary { tickets: AccountTicket[] }
