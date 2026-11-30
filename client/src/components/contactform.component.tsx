import { useId, useState, type FormEvent } from "react";
import { AlertCircle, Check, ClipboardCopy } from "lucide-react";
import { useSearchParams } from "react-router-dom";

const enquiryTypes = {
  ticket: "Events & tickets",
  planning: "Event planning & hosting",
  partnership: "Partnerships & sponsorships",
  press: "Press & media",
  other: "Something else",
} as const;
type EnquiryType = keyof typeof enquiryTypes;
type CopyStatus = "idle" | "copying" | "copied" | "fallback";
const isEnquiryType = (value: string | null): value is EnquiryType =>
  value !== null && Object.hasOwn(enquiryTypes, value);

const ContactForm = () => {
  const formId = useId();
  const [params] = useSearchParams();
  const [fields, setFields] = useState(() => {
    const type = params.get("enquiry");
    const format = params.get("format");
    return {
      name: "",
      email: "",
      type: isEnquiryType(type) ? type : ("ticket" as EnquiryType),
      message: format ? `I’m interested in ${format}.\n\n` : "",
    };
  });
  const [status, setStatus] = useState<CopyStatus>("idle");
  const [prepared, setPrepared] = useState("");
  const [error, setError] = useState("");

  function updateField<K extends keyof typeof fields>(
    field: K,
    value: (typeof fields)[K],
  ) {
    setFields((current) => ({ ...current, [field]: value }));
    setStatus("idle");
    setPrepared("");
    setError("");
  }

  async function handleCopy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!fields.name.trim() || !fields.message.trim()) {
      setError("Please add your name and a message before copying.");
      return;
    }
    const enquiry = [
      `Enquiry: ${enquiryTypes[fields.type]}`,
      `Name: ${fields.name.trim()}`,
      `Email: ${fields.email.trim()}`,
      "",
      fields.message.trim(),
    ].join("\n");
    setStatus("copying");
    try {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(enquiry);
      setStatus("copied");
    } catch {
      setPrepared(enquiry);
      setStatus("fallback");
    }
  }

  return (
    <div className="rounded-3xl border border-ink/10 bg-white/70 p-5 sm:p-8 lg:p-10">
      <p className="eyebrow mb-4">Let’s connect</p>
      <h2 className="text-xl tracking-tight sm:text-2xl">
        What do you have in mind?
      </h2>
      <p id={`${formId}-availability`} className="muted mt-4 mb-8 text-sm">
        Online messaging isn’t available yet. You can prepare and copy an
        enquiry below. Copying does not send your message.
      </p>
      <form onSubmit={handleCopy} aria-describedby={`${formId}-availability`}>
        <fieldset disabled={status === "copying"} className="min-w-0 space-y-6">
          <legend className="sr-only">Prepare your enquiry</legend>
          <div>
            <label
              htmlFor={`${formId}-type`}
              className="mb-2 block font-display text-sm font-medium"
            >
              I’m reaching out about
            </label>
            <select
              id={`${formId}-type`}
              value={fields.type}
              onChange={(e) =>
                updateField("type", e.target.value as EnquiryType)
              }
              className="field-input"
            >
              {Object.entries(enquiryTypes).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${formId}-name`}
                className="mb-2 block font-display text-sm font-medium"
              >
                Your name
              </label>
              <input
                id={`${formId}-name`}
                name="name"
                autoComplete="name"
                required
                maxLength={120}
                value={fields.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="Full name"
                className="field-input"
              />
            </div>
            <div>
              <label
                htmlFor={`${formId}-email`}
                className="mb-2 block font-display text-sm font-medium"
              >
                Email address
              </label>
              <input
                id={`${formId}-email`}
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={fields.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="you@example.com"
                className="field-input"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor={`${formId}-message`}
              className="mb-2 block font-display text-sm font-medium"
            >
              Your message
            </label>
            <textarea
              id={`${formId}-message`}
              name="message"
              required
              rows={6}
              maxLength={5000}
              value={fields.message}
              onChange={(e) => updateField("message", e.target.value)}
              placeholder="Tell us about your event, a collaboration, or a ticket enquiry…"
              className="field-input min-h-40 resize-y"
            />
          </div>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-xs leading-6 text-ink/55">
              All fields are required.
              <br />
              Your message stays in this browser until copied.
            </p>
            <button
              type="submit"
              disabled={status === "copying"}
              aria-busy={status === "copying"}
              className="button-primary shrink-0 disabled:opacity-60"
            >
              {status === "copying" ? "Copying…" : "Copy enquiry"}
              <ClipboardCopy size={17} aria-hidden="true" />
            </button>
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="mt-5 text-sm text-red-800">
            {error}
          </p>
        )}
        <div aria-live="polite" aria-atomic="true">
          {status === "copied" && (
            <p className="mt-6 flex gap-3 rounded-xl border border-emerald-900/15 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900">
              <Check size={20} className="shrink-0" aria-hidden="true" />
              Enquiry copied. Paste it into your preferred messaging app when
              you’re ready.
            </p>
          )}
          {status === "fallback" && (
            <div className="mt-6 rounded-xl border border-primary/25 bg-cream p-4">
              <p className="mb-4 flex gap-3 text-sm leading-6">
                <AlertCircle
                  size={20}
                  className="shrink-0 text-deep-primary"
                  aria-hidden="true"
                />
                Your browser couldn’t copy the enquiry. Select and copy the
                prepared text below.
              </p>
              <label
                htmlFor={`${formId}-prepared`}
                className="mb-2 block font-display text-sm"
              >
                Prepared enquiry
              </label>
              <textarea
                id={`${formId}-prepared`}
                readOnly
                rows={8}
                value={prepared}
                onFocus={(e) => e.currentTarget.select()}
                className="field-input resize-y"
              />
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
export default ContactForm;
