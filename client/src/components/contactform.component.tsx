import { useId, useRef, useState, type FormEvent } from "react";
import { ClipboardCopy, Mail } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import EnquiryFields from "./enquiryfields.component";
import { contactEmail, enquiryMailto, formatEnquiry, isEnquiryType, type Enquiry } from "../lib/enquiry";
import { cardSurface, feedbackError, feedbackNeutral, feedbackSuccess } from "../lib/ui-styles";

type EnquiryStatus = "idle" | "draft" | "copying" | "copied" | "fallback";

export default function ContactForm() {
  const formId = useId();
  const form = useRef<HTMLFormElement>(null);
  const [params] = useSearchParams();
  const [fields, setFields] = useState<Enquiry>(() => {
    const type = params.get("enquiry");
    const format = params.get("format");
    return { name: "", email: "", type: isEnquiryType(type) ? type : "ticket", message: format ? `I’m interested in ${format}.\n\n` : "" };
  });
  const [status, setStatus] = useState<EnquiryStatus>("idle");
  const [prepared, setPrepared] = useState("");
  const [error, setError] = useState("");

  function updateField<K extends keyof Enquiry>(field: K, value: Enquiry[K]) {
    setFields((current) => ({ ...current, [field]: value }));
    setStatus("idle");
    setPrepared("");
    setError("");
  }

  function prepare() {
    if (!form.current?.reportValidity()) return null;
    if (!fields.name.trim() || !fields.message.trim()) {
      setError("Please add your name and a message before continuing.");
      return null;
    }
    setError("");
    const enquiry = formatEnquiry(fields);
    setPrepared(enquiry);
    return enquiry;
  }

  function openEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!prepare()) return;
    setStatus("draft");
    try {
      window.location.assign(enquiryMailto(fields));
    } catch {
      setStatus("fallback");
      setError("Your email app couldn’t open. Copy your enquiry and send it to the address below.");
    }
  }

  async function copyEnquiry() {
    const enquiry = prepare();
    if (!enquiry) return;
    setStatus("copying");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(enquiry);
      setStatus("copied");
    } catch {
      setStatus("fallback");
    }
  }

  return (
    <div className={`${cardSurface} rounded-3xl p-5 text-foreground sm:p-8 lg:p-10`}>
      <p className="eyebrow mb-4">Let’s connect</p>
      <h2 className="text-xl tracking-tight sm:text-2xl">What do you have in mind?</h2>
      <p id={`${formId}-help`} className="muted mt-4 mb-8 text-sm">We’ll open your email app with the details filled in. Review your enquiry and press Send to reach us.</p>
      <form ref={form} onSubmit={openEmail} aria-describedby={`${formId}-help`}>
        <fieldset disabled={status === "copying"} className="min-w-0 space-y-6">
          <legend className="sr-only">Prepare your enquiry</legend>
          <EnquiryFields id={formId} fields={fields} onChange={updateField} />
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="button-primary">Open email draft <Mail size={17} aria-hidden="true" /></button>
            <button type="button" onClick={() => void copyEnquiry()} aria-busy={status === "copying"} className="button-secondary disabled:opacity-60">{status === "copying" ? "Copying…" : "Copy enquiry"} <ClipboardCopy size={17} aria-hidden="true" /></button>
          </div>
          <p className="break-words text-xs leading-6 text-subtle">All fields are required. Send your enquiry to <a href={`mailto:${contactEmail}`} className="text-foreground underline underline-offset-4">{contactEmail}</a>.</p>
        </fieldset>
        {error && <p role="alert" className={`${feedbackError} mt-5 rounded-xl border p-4 text-sm leading-6`}>{error}</p>}
        <div aria-live="polite" aria-atomic="true">
          {status === "draft" && <p className={`${feedbackNeutral} mt-6 rounded-xl border p-4 text-sm leading-6`}>Your draft is ready. Send it from your email app. If nothing opened, use Copy enquiry.</p>}
          {status === "copied" && <p className={`${feedbackSuccess} mt-6 rounded-xl border p-4 text-sm leading-6`}>Enquiry copied. Paste it into your email app and send it to us.</p>}
          {status === "fallback" && (
            <div className={`${feedbackNeutral} mt-6 rounded-xl border p-4`}>
              <p className="mb-4 text-sm leading-6">Select and copy the text below, then email it to {contactEmail}.</p>
              <label htmlFor={`${formId}-prepared`} className="mb-2 block font-display text-sm">Prepared enquiry</label>
              <textarea id={`${formId}-prepared`} readOnly rows={7} value={prepared} onFocus={(event) => event.currentTarget.select()} className="field-input resize-y" />
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
