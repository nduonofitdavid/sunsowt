import { useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { api, errorMessage, formatMoney, jsonBody, type LiveEvent } from "../lib/api";
import { cardSurface, feedbackError } from "../lib/ui-styles";
import QuantitySelector from "./quantityselector.component";
import GuestRecipients, { type GuestRecipient } from "./guestrecipients.component";
import { useNow } from "../hooks/useNow";

export default function EventBooking({ event }: { event: LiveEvent }) {
  const { user, status } = useAuth();
  const now = useNow();
  const ended = new Date(event.end_date).getTime() <= now;
  const [selected, setSelected] = useState("");
  const [count, setCount] = useState(1);
  const [delivery, setDelivery] = useState<"buyer" | "individual">("buyer");
  const [recipients, setRecipients] = useState<Record<number, GuestRecipient>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const price = event.prices.find((item) => item.ticket_type_name === selected) || event.prices[0];
  const guests = Array.from({ length: count }, (_, index) => recipients[index] || {
    email: index === 0 ? user?.email || "" : "",
    firstname: "",
    lastname: "",
  });
  const checkout = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    if (!user || !price || new Date(event.end_date).getTime() <= Date.now() || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ payment_url: string }>("/payments/buy-ticket", jsonBody({
        event_id: event.id, firstname: user.firstname, lastname: user.lastname, email: user.email,
        count, type: price.ticket_type_name, delivery_mode: delivery,
        ...(delivery === "individual" ? { attendees: guests.map((guest) => ({
          email: guest.email.trim() || null, firstname: guest.firstname.trim() || null, lastname: guest.lastname.trim() || null,
        })) } : {}),
      }));
      const paymentUrl = new URL(result.payment_url);
      if (paymentUrl.protocol !== "https:" || paymentUrl.hostname !== "checkout.paystack.com" || paymentUrl.username || paymentUrl.password) {
        throw new Error("The payment provider returned an invalid checkout address. Please contact us before trying again.");
      }
      window.location.assign(paymentUrl.href);
    } catch (error) {
      setError(errorMessage(error));
      setBusy(false);
    }
  };
  return (
    <aside className={`${cardSurface} rounded-3xl p-5 sm:p-7 lg:sticky lg:top-[calc(var(--nav-clearance)+8px)]`}>
      <h2 className="text-xl">{ended ? "Ticket sales closed" : "Tickets"}</h2>
      <p className="mt-3 text-xs leading-6 text-subtle">{ended ? "This event has ended. Explore the event photos or find your next Sunsowt night out." : !price ? "Ticket details haven’t been announced yet. Check back for availability, and browse the event photos below." : "Choose your tickets and pay securely with Paystack. One order, a separate entry pass for every guest."}</p>
      {ended ? <Link to="/events#upcoming-events" className="button-primary mt-6 w-full text-xs">Browse upcoming events <ArrowUpRight size={16} aria-hidden="true" /></Link> : price && (
        <form className="mt-6" onSubmit={checkout}>
          <fieldset disabled={busy} className="min-w-0 space-y-5">
            <label className="block font-display text-sm">Ticket type
              <select value={price.ticket_type_name} onChange={(event) => setSelected(event.target.value)} className="field-input mt-2">
                {event.prices.map((item) => <option key={item.ticket_type_id} value={item.ticket_type_name}>{item.ticket_type_name} · {formatMoney(item.price)}</option>)}
              </select>
            </label>
            <QuantitySelector value={count} onChange={setCount} disabled={busy} />
            {user && <fieldset className="min-w-0 space-y-3">
              <legend className="mb-3 font-display text-sm">Ticket delivery</legend>
              {([
                ["buyer", "Keep all tickets", "One purchase in your account. Assign guests whenever you’re ready."],
                ["individual", "Send tickets to guests", "Each guest receives their own pass by email."],
              ] as const).map(([value, label, hint]) => <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${delivery === value ? "border-control-line bg-surface-muted" : "border-line"}`}>
                <input type="radio" name="ticket-delivery" value={value} checked={delivery === value} onChange={() => setDelivery(value)} className="mt-1 size-4 shrink-0 accent-deep-primary" />
                <span className="min-w-0 text-xs font-medium">{label}<span className="mt-1 block font-normal leading-5 text-subtle">{hint}</span></span>
              </label>)}
              {delivery === "individual" && <GuestRecipients guests={guests} onChange={(index, guest) => setRecipients((previous) => ({ ...previous, [index]: guest }))} />}
            </fieldset>}
            <div className="flex items-center justify-between gap-4 font-display"><span>Total</span><strong className="text-xl">{formatMoney(price.price * count)}</strong></div>
            {user && <p className="break-words text-xs leading-6 text-subtle">Order confirmation: {user.email}<br />Each QR code admits one person. Manage all passes together in your account after payment.</p>}
            {error && <p role="alert" className={`${feedbackError} rounded-xl border p-4 text-xs leading-6`}>{error}</p>}
            {status === "authenticated" ? <button type="submit" className="button-primary w-full disabled:opacity-60">{busy ? "Opening secure checkout…" : "Continue to payment"}<ArrowUpRight size={17} aria-hidden="true" /></button> : status === "loading" ? <p role="status" className="text-xs text-subtle">Checking your account…</p> : <Link to={`/auth/login?next=${encodeURIComponent(`/events/${event.id}`)}`} className="button-primary w-full">Sign in to book<ArrowUpRight size={17} aria-hidden="true" /></Link>}
          </fieldset>
        </form>
      )}
    </aside>
  );
}
