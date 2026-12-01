import { useId } from "react";
import { Minus, Plus } from "lucide-react";

export default function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 20,
  disabled = false,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  const id = useId();
  const buttonClass =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-foreground transition-colors hover:border-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-35";
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 font-display text-sm">Quantity</legend>
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface-muted/50 p-3">
        <button
          type="button"
          className={buttonClass}
          aria-label="Remove one ticket"
          aria-controls={id}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <output
          id={id}
          aria-live="polite"
          aria-atomic="true"
          className="flex min-w-14 flex-col items-center font-display text-xl font-semibold tabular-nums"
        >
          {value}
          <span className="text-[10px] font-normal text-foreground/65">
            {value === 1 ? "ticket" : "tickets"}
          </span>
        </output>
        <button
          type="button"
          className={buttonClass}
          aria-label="Add one ticket"
          aria-controls={id}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 text-[11px] text-foreground/60">
        Up to {max} tickets per order.
      </p>
    </fieldset>
  );
}
