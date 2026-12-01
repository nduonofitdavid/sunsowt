import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useApiResource } from "../hooks/useApiResource";
import { api, errorMessage, formatDate, formatMoney, jsonBody, } from "../lib/api";
import type { LiveEvent } from "../lib/api";
import QuantitySelector from "../components/quantityselector.component";
import { cardSurface, feedbackError } from "../lib/ui-styles";
import { usePageTitle } from "../hooks/usePageTitle";
import { isResourceId } from "../lib/resource-id";
import NotFound from "./notfound.page";

export default function LiveEventPage() {
  const { id } = useParams();
  const { user, status } = useAuth();
  const {
    data: event,
    loading,
    error,
    errorStatus,
    reload,
  } = useApiResource<LiveEvent>(isResourceId(id) ? `/events/${encodeURIComponent(id || "")}` : null);
  usePageTitle(event?.title);
  const [selected, setSelected] = useState("");
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const selectedPrice =
    event?.prices.find((price) => price.ticket_type_name === selected) ||
    event?.prices[0];
  const checkout = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    if (!user || !event || !selectedPrice || busy) return;
    setBusy(true);
    setCheckoutError("");
    try {
      const result = await api<{ payment_url: string; reference: string }>(
        "/payments/buy-ticket",
        jsonBody({
          event_id: event.id,
          firstname: user.firstname,
          lastname: user.lastname,
          email: user.email,
          count,
          type: selectedPrice.ticket_type_name,
        }),
      );
      const paymentUrl = new URL(result.payment_url);
      if (
        paymentUrl.protocol !== "https:" ||
        paymentUrl.hostname !== "checkout.paystack.com" ||
        paymentUrl.username ||
        paymentUrl.password
      )
        throw new Error(
          "The payment provider returned an invalid checkout address. Please contact us before trying again.",
        );
      window.location.assign(paymentUrl.href);
    } catch (error) {
      setCheckoutError(errorMessage(error));
      setBusy(false);
    }
  };
  if (!isResourceId(id) || errorStatus === 404) return <NotFound title="We couldn’t find this event." message="This event link is unavailable. Explore the latest Sunsowt events to find your next night out." />;
  return (
    <section className="page-shell section-space">
      <Link
        to="/events"
        className="mb-8 inline-flex min-h-11 items-center gap-2 font-display text-sm text-foreground/65"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        All events
      </Link>
      {loading && (
        <p role="status" className="muted py-10 text-sm">
          Opening this event…
        </p>
      )}
      {error && (
        <div className={`${cardSurface} rounded-2xl p-6`}>
          <h1 className="text-xl">We couldn’t open this event.</h1>
          <p role="alert" className="muted mt-3 text-sm">
            {error}
          </p>
          <button
            type="button"
            onClick={reload}
            className="button-primary mt-5"
          >
            Try again
          </button>
        </div>
      )}
      {event && (
        <>
          <p className="eyebrow mb-4">{event.event_type}</p>
          <h1 className="display-heading max-w-3xl">{event.title}</h1>
          <div className="mt-9 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            <div className="min-w-0">
              <img
                src={event.image_path}
                alt=""
                className="max-h-[560px] w-full rounded-3xl object-cover"
              />
              <div className="mt-7 space-y-4">
                <p className="flex items-start gap-3 text-sm leading-6">
                  <CalendarDays
                    size={20}
                    className="shrink-0 text-deep-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {formatDate(event.start_date)}
                    <span className="muted block text-xs">
                      Until {formatDate(event.end_date)}
                    </span>
                  </span>
                </p>
                <p className="flex items-start gap-3 text-sm leading-6">
                  <MapPin
                    size={20}
                    className="shrink-0 text-deep-primary"
                    aria-hidden="true"
                  />
                  {event.location}
                </p>
                <p className="muted whitespace-pre-line pt-3 text-sm">
                  {event.description}
                </p>
              </div>
            </div>
            <aside
              className={`${cardSurface} rounded-3xl p-6 sm:p-8 lg:sticky lg:top-24`}
            >
              <h2 className="text-2xl">Make it your night.</h2>
              <p className="muted mt-3 text-xs">
                Choose your tickets and pay securely with Paystack. Your tickets
                appear in your account after payment is confirmed.
              </p>
              {selectedPrice && (
                <form className="mt-6 space-y-5" onSubmit={checkout}>
                  <label className="block font-display text-sm">
                    Ticket type
                    <select
                      value={selectedPrice.ticket_type_name}
                      onChange={(event) => setSelected(event.target.value)}
                      disabled={busy}
                      className="field-input mt-2"
                    >
                      {event.prices.map((price) => (
                        <option
                          key={price.ticket_type_id}
                          value={price.ticket_type_name}
                        >
                          {price.ticket_type_name} · {formatMoney(price.price)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <QuantitySelector
                    value={count}
                    onChange={setCount}
                    disabled={busy}
                  />
                  <div className="flex items-center justify-between gap-4 font-display">
                    <span>Total</span>
                    <strong className="text-xl">
                      {formatMoney(selectedPrice.price * count)}
                    </strong>
                  </div>
                  {user && (
                    <p className="muted break-words text-xs">
                      For {user.firstname} {user.lastname}
                      <br />
                      {user.email}
                      <br />
                      Each ticket admits one person. All tickets stay in this
                      account.
                    </p>
                  )}
                  {checkoutError && (
                    <p
                      role="alert"
                      className={`${feedbackError} rounded-xl border p-4 text-xs leading-6`}
                    >
                      {checkoutError}
                    </p>
                  )}
                  {status === "authenticated" ? (
                    <button
                      type="submit"
                      disabled={busy}
                      className="button-primary w-full disabled:opacity-60"
                    >
                      {busy
                        ? "Opening secure checkout…"
                        : "Continue to payment"}
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </button>
                  ) : status === "loading" ? (
                    <p role="status" className="muted text-xs">
                      Checking your account…
                    </p>
                  ) : (
                    <Link
                      to={`/auth/login?next=${encodeURIComponent(`/events/live/${event.id}`)}`}
                      className="button-primary w-full"
                    >
                      Sign in to book
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </Link>
                  )}
                </form>
              )}
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
