import type { ReactNode } from "react";
import { Inbox, RefreshCw } from "lucide-react";
import { adminSecondaryButton } from "../../lib/admin-styles";

export function ResourceState({
  loading,
  error,
  empty,
  onRetry,
  emptyTitle = "Nothing here yet",
  emptyMessage = "New activity will appear here.",
  children,
}: {
  loading: boolean;
  error: string;
  empty?: boolean;
  onRetry: () => void;
  emptyTitle?: string;
  emptyMessage?: string;
  children: ReactNode;
}) {
  if (loading)
    return (
      <div
        className="grid gap-3.5 p-7 [&>span]:h-10 [&>span]:rounded-md [&>span]:bg-surface-muted motion-safe:[&>span]:animate-pulse [&>span:nth-child(2)]:w-[85%] [&>span:nth-child(3)]:w-[92%] [&>p]:text-xs [&>p]:text-subtle"
        role="status"
        aria-label="Loading workspace data"
      >
        <span />
        <span />
        <span />
        <span />
        <p>Loading…</p>
      </div>
    );
  if (error)
    return (
      <div className="flex min-h-60 flex-col items-center gap-3 px-6 py-10 text-center [&>svg]:mb-1 [&>svg]:text-[#7c8966] [&>h3]:text-lg [&>h3]:font-medium [&>p]:max-w-md [&>p]:text-xs [&>p]:leading-relaxed [&>p]:text-subtle">
        <RefreshCw size={25} aria-hidden="true" />
        <h3>We couldn’t load this</h3>
        <p role="alert">{error}</p>
        <button className={adminSecondaryButton} onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  if (empty)
    return (
      <div className="flex min-h-60 flex-col items-center gap-3 px-6 py-10 text-center [&>svg]:mb-1 [&>svg]:text-[#7c8966] [&>h3]:text-lg [&>h3]:font-medium [&>p]:max-w-md [&>p]:text-xs [&>p]:leading-relaxed [&>p]:text-subtle">
        <Inbox size={28} aria-hidden="true" />
        <h3>{emptyTitle}</h3>
        <p>{emptyMessage}</p>
      </div>
    );
  return children;
}
