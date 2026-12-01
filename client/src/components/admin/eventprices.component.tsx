import { Plus, Trash2 } from "lucide-react";
import type { TicketCategory } from "../../lib/admin-api";
import { adminField, adminIconButton, adminTextLink } from "../../lib/admin-styles";

export interface EventPriceDraft {
  key: string;
  ticket_type_id: string;
  price: number;
}

export default function EventPrices({ prices, ticketTypes, onChange }: {
  prices: EventPriceDraft[];
  ticketTypes: TicketCategory[];
  onChange: (prices: EventPriceDraft[]) => void;
}) {
  const update = (key: string, changes: Partial<Pick<EventPriceDraft, "ticket_type_id" | "price">>) => {
    onChange(prices.map((price) => price.key === key ? { ...price, ...changes } : price));
  };

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-medium tracking-tight">Tickets & pricing</h3>
          <p className="mt-1 text-xs text-subtle">Set prices in whole Nigerian naira.</p>
        </div>
        <button type="button" className={adminTextLink} disabled={prices.length >= ticketTypes.length || prices.length >= 50} onClick={() => onChange([...prices, {
          key: crypto.randomUUID(),
          ticket_type_id: ticketTypes.find((type) => !prices.some((price) => price.ticket_type_id === type.id))?.id || "",
          price: 0,
        }])}>
          <Plus size={15} aria-hidden="true" /> Add tier
        </button>
      </div>
      <div className="flex flex-col gap-3">
        {prices.map((price, index) => (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_40px] items-end gap-2 rounded-lg bg-surface-muted p-3 min-[480px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_40px] max-[479px]:[&>label:first-child]:col-span-2" key={price.key}>
            <label className={adminField}>
              Ticket type
              <select value={price.ticket_type_id} required onChange={(event) => update(price.key, { ticket_type_id: event.target.value })}>
                <option value="" disabled>Select type</option>
                {ticketTypes.map((type) => (
                  <option value={type.id} key={type.id} disabled={prices.some((other) => other.key !== price.key && other.ticket_type_id === type.id)}>{type.name}</option>
                ))}
              </select>
            </label>
            <label className={adminField}>
              Price (₦)
              <input type="number" value={price.price || ""} min={1} max={100000000} step={1} required placeholder="5000" onChange={(event) => update(price.key, { price: Number(event.target.value) })} />
            </label>
            <button type="button" className={`${adminIconButton} mb-1`} aria-label={`Remove ticket tier ${index + 1}`} disabled={prices.length === 1} onClick={() => onChange(prices.filter((item) => item.key !== price.key))}>
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
