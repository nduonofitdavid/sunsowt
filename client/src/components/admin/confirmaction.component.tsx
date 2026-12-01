import type { ReactNode } from "react";
import { Modal } from "./modal.component";
import { Feedback } from "./feedback.component";
import { adminButton, adminSecondaryButton, adminDangerButton, adminModalBody, adminModalFooter, } from "../../lib/admin-styles";

export function ConfirmAction({
  title,
  description,
  confirmLabel,
  busy,
  error,
  onConfirm,
  onClose,
  danger = false,
  children,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  busy: boolean;
  error: string;
  onConfirm: () => void;
  onClose: () => void;
  danger?: boolean;
  children?: ReactNode;
}) {
  return (
    <Modal
      title={title}
      description={description}
      busy={busy}
      onClose={onClose}
    >
      <div className={`${adminModalBody} space-y-4`}>
        {children}
        <Feedback error={error} />
      </div>
      <div className={adminModalFooter}>
        <button
          type="button"
          className={adminSecondaryButton}
          disabled={busy}
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className={danger ? adminDangerButton : adminButton}
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? "Saving…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
