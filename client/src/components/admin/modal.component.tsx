import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { adminIconButton } from "../../lib/admin-styles";

export function Modal({
  title,
  description,
  children,
  onClose,
  busy = false,
  wide = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`m-auto max-h-[calc(100dvh-20px)] max-w-none overflow-y-auto rounded-xl border border-line bg-surface p-0 text-foreground shadow-2xl backdrop:bg-[#10170d]/80 backdrop:backdrop-blur-sm sm:max-h-[calc(100dvh-40px)] sm:rounded-2xl ${wide ? "w-[min(780px,calc(100%-20px))] sm:w-[min(780px,calc(100%-30px))]" : "w-[min(540px,calc(100%-20px))] sm:w-[min(540px,calc(100%-30px))]"}`}
      aria-labelledby={id}
      aria-describedby={description ? `${id}-description` : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="flex items-start gap-4 border-b border-line px-5 py-6 sm:px-7">
        <div className="min-w-0 flex-1">
          <p className="mb-2 font-display text-[10px] font-medium tracking-[0.13em] text-subtle uppercase">
            Sunsowt operations
          </p>
          <h2
            id={id}
            className="text-2xl leading-tight font-medium tracking-[-0.04em]"
          >
            {title}
          </h2>
          {description && (
            <p
              id={`${id}-description`}
              className="mt-2.5 text-xs leading-relaxed text-subtle"
            >
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          className={adminIconButton}
          aria-label="Close dialog"
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
