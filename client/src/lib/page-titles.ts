import { matchPath } from "react-router-dom";

const pageTitles: Record<string, string> = {
  "/": "Good nights. Great stories.",
  "/events": "Events & tickets",
  "/about": "Our story",
  "/collaborate": "Collaborate",
  "/contact-us": "Contact",
  "/auth/login": "Sign in",
  "/auth/sign-up": "Create your account",
  "/auth/forgot-password": "Recover your account",
  "/auth/password-reset": "Reset your password",
  "/auth/reset-password": "Reset your password",
  "/auth/password-setup": "Set your password",
  "/account": "Your account & tickets",
  "/tickets/claim": "Accept your ticket",
  "/payment/verify": "Payment status",
  "/admin": "Admin overview",
  "/admin/events": "Manage events",
  "/admin/tickets": "Tickets & entry",
  "/admin/scan": "Scan & verify tickets",
  "/admin/transactions": "Transactions",
  "/admin/customers": "Customers",
  "/admin/emails": "Email delivery",
};

export const formatPageTitle = (title: string) => `${title} | Sunsowt Entertainment`;

export function getPageTitle(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (pageTitles[path.toLowerCase()]) return pageTitles[path.toLowerCase()];
  if (matchPath("/events/live/:id", path)) return "Event & tickets";
  if (matchPath("/events/:id/photos", path)) return "Event photos";
  if (matchPath("/events/:id", path)) return "Event & tickets";
  if (matchPath("/account/orders/:id", path)) return "Manage your tickets";
  if (matchPath("/account/tickets/:id", path) || matchPath("/tickets/:id", path)) return "Your ticket";
  if (matchPath("/tickets/verify/:id", path)) return "Verify guest admission";
  return "Page not found";
}
