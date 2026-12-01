import { ArrowLeft, ArrowRight } from "lucide-react";
import { adminIconButton } from "../../lib/admin-styles";

export function Pagination({
  offset,
  size,
  count,
  total,
  onChange,
  loading = false,
}: {
  offset: number;
  size: number;
  count: number;
  total?: number;
  onChange: (offset: number) => void;
  loading?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-3 font-display text-xs text-subtle sm:px-6">
      <p>
        {count ? `${offset + 1}–${offset + count}` : "0 results"}
        {total !== undefined ? ` of ${total}` : ""}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          className={adminIconButton}
          aria-label="Previous page"
          disabled={loading || offset === 0}
          onClick={() => onChange(Math.max(0, offset - size))}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          type="button"
          className={adminIconButton}
          aria-label="Next page"
          disabled={
            loading ||
            (total !== undefined ? offset + count >= total : count < size)
          }
          onClick={() => onChange(offset + size)}
        >
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
