import { ArrowLeft, ArrowRight } from "lucide-react";

interface EventPaginationProps {
  label: string;
  page: number;
  hasNext: boolean;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export default function EventPagination({ label, page, hasNext, loading, onPageChange }: EventPaginationProps) {
  if (page === 0 && !hasNext) return null;
  return (
    <nav className="mt-7 flex flex-wrap items-center justify-between gap-3" aria-label={label}>
      <button type="button" disabled={loading || page === 0} onClick={() => onPageChange(Math.max(0, page - 1))} className="button-secondary text-xs disabled:cursor-not-allowed disabled:opacity-40"><ArrowLeft size={15} aria-hidden="true" /> Previous</button>
      <span className="text-xs text-subtle" aria-live="polite">Page {page + 1}</span>
      <button type="button" disabled={loading || !hasNext} onClick={() => onPageChange(page + 1)} className="button-secondary text-xs disabled:cursor-not-allowed disabled:opacity-40">Next <ArrowRight size={15} aria-hidden="true" /></button>
    </nav>
  );
}
