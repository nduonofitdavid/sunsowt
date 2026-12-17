import { useEffect, useRef } from "react";
import { ArrowUpRight, CheckCircle2, Clock3, CircleAlert } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useApiResource } from "../hooks/useApiResource";
import type { PaymentResult } from "../lib/api";
import { clearResourceCache } from "../lib/resource-cache";
import { cardSurface } from "../lib/ui-styles";
import Reveal from "../components/reveal.component";

export default function PaymentPage() {
  const [params] = useSearchParams();
  const reference = params.get("reference") || params.get("trxref");
  const validReference =
    reference && reference.length <= 500 ? reference : null;
  const { data, loading, error, reload } = useApiResource<PaymentResult>(
    validReference
      ? `/payments/verify/${encodeURIComponent(validReference)}`
      : null,
  );
  const invalidatedVerification = useRef("");
  useEffect(() => {
    if (!data || data.status === "ongoing" || !validReference) return;
    const key = `${data.transaction_id || validReference}:${data.status}`;
    if (invalidatedVerification.current === key) return;
    // Verification is a GET that can issue tickets or change a purchase status.
    clearResourceCache();
    invalidatedVerification.current = key;
  }, [data, validReference]);
  const Icon =
    data?.status === "success"
      ? CheckCircle2
      : data?.status === "ongoing" || loading
        ? Clock3
        : CircleAlert;
  return (
    <section className="section-space pt-30 pb-20 px-5 md:px-auto bg-black border-b-1 border-b-midnight-gray">
      <div
        className={`border border-line bg-black text-white shadow-card mx-auto max-w-xl rounded-3xl p-6 sm:p-10`}
      >
        <Reveal immediate>
          <Icon
            size={34}
            strokeWidth={1.5}
            className="mb-7 text-deep-primary"
            aria-hidden="true"
          />
          <p className="eyebrow mb-4">Payment status</p>
        </Reveal>
        <h1 className="section-heading">
          {loading
            ? "Checking your payment…"
            : !validReference
              ? "Payment reference missing."
              : error
                ? "We couldn’t confirm this payment yet."
                : data?.message || "Check your payment."}
        </h1>
        {loading && (
          <p role="status" className="muted mt-5 text-sm">
            Please wait while we confirm your payment with the provider.
          </p>
        )}
        {!validReference && (
          <p className="muted mt-5 text-sm">
            Open your purchase history to check a payment using its reference.
          </p>
        )}
        {error && (
          <p role="alert" className="muted mt-5 text-sm">
            {error} Check your purchase history before making another payment.
          </p>
        )}
        {data?.status === "success" && (
          <>
            <p className="muted mt-5 text-sm">
              Your payment is confirmed.{" "}
              {data.ticket_count === 1
                ? "Your ticket is"
                : `Your ${data.ticket_count} tickets are`}{" "}
              ready in your account as one purchase. Open the order to view
              individual passes, add guests, or resend a ticket email.
            </p>
            <Link to={data.transaction_id ? `/account/orders/${data.transaction_id}` : "/account"} className="button-primary mt-6 w-full">
              Manage {data.ticket_count === 1 ? "my ticket" : `my ${data.ticket_count} tickets`}
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </>
        )}
        {data?.status === "ongoing" && (
          <p className="muted mt-5 text-sm">
            Your payment is still processing. You can check again in a moment or
            return to your purchase history later.
          </p>
        )}
        {data?.status === "failed" && (
          <p className="muted mt-5 text-sm">
            No tickets have been issued for this payment. If you were charged,
            check the status again or contact us with the reference below.
          </p>
        )}
        {data?.status === "review_required" && (
          <p className="muted mt-5 text-sm">
            We need to review this payment before tickets can be issued.{" "}
            <Link
              to="/contact-us"
              className="text-deep-primary underline underline-offset-4"
            >
              Contact us
            </Link>{" "}
            with your reference.
          </p>
        )}
        {data?.status === "refunded" && (
          <p className="muted mt-5 text-sm">
            This payment was reversed or refunded. Tickets from this purchase
            are no longer valid for entry.
          </p>
        )}
        {validReference && (
          <p className="mt-6 break-all font-display text-[11px] leading-5 text-subtle">
            Reference: {validReference}
          </p>
        )}
        <div className="mt-7 flex flex-wrap gap-3">
          {!loading &&
            validReference &&
            (error ||
              data?.status === "ongoing" ||
              data?.status === "failed") && (
              <button type="button" onClick={reload} className="button-primary">
                Check again
              </button>
            )}
          <Link to="/account" className="button-secondary">
            My tickets & purchases
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
