import { useId } from "react";
import { Search, X } from "lucide-react";

export default function PhotoLibraryFilters({ categories, category, query, filtered, onQueryChange, onSearch, onCategoryChange, onReset }: {
  categories: string[];
  category: string;
  query: string;
  filtered: boolean;
  onQueryChange: (query: string) => void;
  onSearch: (query: string) => void;
  onCategoryChange: (category: string) => void;
  onReset: () => void;
}) {
  const id = useId();
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSearch(query.trim()); }} className="mb-7 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(160px,220px)_auto] sm:items-end" aria-label="Find an event photo library">
      <label htmlFor={`${id}-query`} className="min-w-0 font-display text-xs text-subtle">
        Search event photos
        <input id={`${id}-query`} type="search" value={query} onChange={(event) => onQueryChange(event.target.value)} maxLength={256} placeholder="Event name" className="field-input mt-2 text-base placeholder:text-xs" />
      </label>
      <label htmlFor={`${id}-category`} className="min-w-0 font-display text-xs text-subtle">
        Category
        <select id={`${id}-category`} value={category} onChange={(event) => onCategoryChange(event.target.value)} className="field-input mt-2">
          <option value="">All categories</option>
          {categories.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="button-secondary text-xs"><Search size={16} aria-hidden="true" /> Search</button>
        {filtered && <button type="button" onClick={onReset} className="inline-flex min-h-11 items-center gap-1.5 px-2 font-display text-xs text-subtle"><X size={15} aria-hidden="true" /> Clear</button>}
      </div>
    </form>
  );
}
