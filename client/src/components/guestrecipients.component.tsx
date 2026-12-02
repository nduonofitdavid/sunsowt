import { useId } from "react";

export interface GuestRecipient { email: string; firstname: string; lastname: string }

export default function GuestRecipients({ guests, onChange }: { guests: GuestRecipient[]; onChange: (index: number, guest: GuestRecipient) => void }) {
  const id = useId();
  return (
    <div>
      <p id={`${id}-hint`} className="text-xs leading-6 text-subtle">Your email is first by default. Add a guest’s email for each pass you want to send. Leave it blank to keep that pass in your order and assign it later.</p>
      <div className="mt-3 max-h-96 space-y-3 overflow-y-auto overscroll-contain pr-1" aria-describedby={`${id}-hint`}>
        {guests.map((guest, index) => (
          <div key={index} className="rounded-2xl border border-line bg-surface-muted/40 p-3">
            <label className="block text-xs font-medium" htmlFor={`${id}-${index}`}>Ticket {index + 1} · email <span className="font-normal text-subtle">(optional)</span></label>
            <input id={`${id}-${index}`} type="email" value={guest.email} onChange={(event) => onChange(index, { ...guest, email: event.target.value })} maxLength={254} autoComplete="off" className="field-input mt-2 text-sm" placeholder="guest@example.com" />
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-subtle">Add a name (optional)</summary>
              <div className="mt-3 grid gap-3 min-[400px]:grid-cols-2">
                <label className="block text-xs">First name<input value={guest.firstname} onChange={(event) => onChange(index, { ...guest, firstname: event.target.value })} maxLength={100} autoComplete="off" className="field-input mt-2 text-sm" /></label>
                <label className="block text-xs">Last name<input value={guest.lastname} onChange={(event) => onChange(index, { ...guest, lastname: event.target.value })} maxLength={100} autoComplete="off" className="field-input mt-2 text-sm" /></label>
              </div>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}
