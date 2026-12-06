import { useId } from "react";
import type { FormEvent, ReactNode } from "react";
import { Search } from "lucide-react";

export function SearchForm({
  placeholder,
  onSearch,
  initialValue = "",
  children,
}: {
  placeholder: string;
  onSearch: (value: string) => void;
  initialValue?: string;
  children?: ReactNode;
}) {
  const id = useId();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(
      String(new FormData(event.currentTarget).get("search") || "").trim(),
    );
  };
  return (
    <form
      className="flex flex-wrap items-center gap-2.5 px-4 py-5 sm:px-6 [&>select]:min-h-11 [&>select]:min-w-0 [&>select]:flex-1 [&>select]:rounded-lg [&>select]:border [&>select]:border-control-line [&>select]:bg-field [&>select]:py-2 [&>select]:pr-7 [&>select]:pl-3 [&>select]:text-sm [&>select]:text-subtle md:[&>select]:max-w-56 md:[&>select]:flex-none md:[&>select]:text-sm"
      onSubmit={submit}
    >
      <div className="flex min-h-11 min-w-0 flex-1 basis-full items-center gap-2.5 rounded-lg border border-control-line bg-field pr-1 pl-3 text-subtle focus-within:border-deep-primary md:min-w-48 md:basis-0">
        <Search size={17} aria-hidden="true" />
        <label className="sr-only text-sm" htmlFor={id}>
          {placeholder}
        </label>
        <input
          id={id}
          className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-subtle placeholder:text-subtle focus-visible:outline-none md:text-sm"
          name="search"
          type="search"
          placeholder={placeholder}
          defaultValue={initialValue}
          maxLength={256}
        />
        <button
          type="submit"
          className="min-h-9 shrink-0 rounded-md bg-surface-muted px-3 py-2 font-display text-xs text-subtle hover:bg-surface-muted"
        >
          Search
        </button>
      </div>
      {children}
    </form>
  );
}
