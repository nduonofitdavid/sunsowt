import { useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useApiResource } from "../../hooks/useApiResource";
import { adminQuery } from "../../lib/admin-api";
import { adminSecondaryButton } from "../../lib/admin-styles";
import { Modal, ResourceState, SearchForm } from ".";

export interface EventOption { id: string; title: string }
interface EventOptionsPage { events: EventOption[]; offset: number; limit: number; has_more: boolean }
const pageSize = 20;

export default function EventPicker({ selected, onChange, onClose }: {
  selected: EventOption | null;
  onChange: (event: EventOption | null) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const options = useApiResource<EventOptionsPage>(adminQuery("events/options", { search, offset, limit: pageSize }), { maxAge: 60_000 });
  const choose = (event: EventOption | null) => { onChange(event); onClose(); };
  return (
    <Modal title="Filter by event" description="Search all events, including previous and disabled events." onClose={onClose}>
      <SearchForm placeholder="Search event titles…" onSearch={(value) => { setSearch(value); setOffset(0); }} />
      <div className="px-4 pb-4 sm:px-6">
        <button type="button" className={`${adminSecondaryButton} mb-3 w-full justify-between`} onClick={() => choose(null)}>
          All events {!selected && <Check size={16} aria-hidden="true" />}
        </button>
        <ResourceState {...options} onRetry={options.reload} empty={!options.data?.events.length} emptyTitle="No events found" emptyMessage="Try another event title.">
          <ul className="space-y-1" aria-label="Event filter options">
            {options.data?.events.map((event) => (
              <li key={event.id}>
                <button type="button" className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-surface-muted focus-visible:bg-surface-muted" onClick={() => choose(event)}>
                  <span className="min-w-0 wrap-anywhere">{event.title}</span>
                  {selected?.id === event.id && <Check size={16} className="shrink-0" aria-label="Selected" />}
                </button>
              </li>
            ))}
          </ul>
        </ResourceState>
      </div>
      <div className="flex items-center justify-between gap-3 bg-surface-muted px-4 py-4 sm:px-6">
        <button type="button" className={adminSecondaryButton} disabled={options.loading || offset === 0} onClick={() => setOffset(Math.max(0, offset - pageSize))}>
          <ArrowLeft size={15} aria-hidden="true" /> Previous
        </button>
        <button type="button" className={adminSecondaryButton} disabled={options.loading || !options.data?.has_more} onClick={() => setOffset(offset + pageSize)}>
          Next <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </Modal>
  );
}
