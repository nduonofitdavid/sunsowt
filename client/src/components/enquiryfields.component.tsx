import { enquiryTypes, type Enquiry, type EnquiryType } from "../lib/enquiry";

interface EnquiryFieldsProps {
  id: string;
  fields: Enquiry;
  onChange: <K extends keyof Enquiry>(field: K, value: Enquiry[K]) => void;
}

const labelClass = "mb-2 block font-display text-sm font-medium";
const inputClass = "field-input text-base placeholder:text-xs";

export default function EnquiryFields({ id, fields, onChange }: EnquiryFieldsProps) {
  return (
    <>
      <div>
        <label htmlFor={`${id}-type`} className={labelClass}>I’m reaching out about</label>
        <select id={`${id}-type`} value={fields.type} onChange={(event) => onChange("type", event.target.value as EnquiryType)} className={inputClass}>
          {Object.entries(enquiryTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className={labelClass}>Your name</label>
          <input id={`${id}-name`} name="name" autoComplete="name" required maxLength={120} value={fields.name} onChange={(event) => onChange("name", event.target.value)} placeholder="Full name" className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={labelClass}>Email address</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" required maxLength={254} value={fields.email} onChange={(event) => onChange("email", event.target.value)} placeholder="you@example.com" className={inputClass} />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-message`} className={labelClass}>Your message</label>
        <textarea id={`${id}-message`} name="message" required rows={5} maxLength={5000} value={fields.message} onChange={(event) => onChange("message", event.target.value)} placeholder="Tell us about your event, a collaboration, or a ticket enquiry…" className={`${inputClass} min-h-36 resize-y`} />
      </div>
    </>
  );
}
