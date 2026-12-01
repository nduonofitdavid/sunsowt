import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate, formatMoney } from "../../lib/api";
import type { AdminTransaction } from "../../lib/admin-api";
import { adminDetailList, adminFeedbackError, adminModalBody, adminSecondaryButton, } from "../../lib/admin-styles";
import { Modal, TransactionBadge } from ".";

export default function TransactionDetails({
  transaction,
  onClose,
}: {
  transaction: AdminTransaction;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Order details"
      description="Payment details and the tickets included in this order."
      onClose={onClose}
    >
      <div className={adminModalBody}>
        <div className="mb-5 rounded-xl bg-surface-muted p-5 text-center">
          <span className="block text-[11px] text-subtle">Order total</span>
          <strong className="mt-1 mb-2.5 block font-display text-3xl font-medium tracking-tight sm:text-4xl">
            {formatMoney(transaction.total_price)}
          </strong>
          <TransactionBadge status={transaction.transaction_status} />
        </div>
        <dl className={adminDetailList}>
          <div>
            <dt>Buyer</dt>
            <dd>
              {transaction.buyer_firstname} {transaction.buyer_lastname}
              <small>{transaction.email}</small>
            </dd>
          </div>
          <div>
            <dt>Event</dt>
            <dd>{transaction.event_title}</dd>
          </div>
          <div>
            <dt>Tickets</dt>
            <dd>
              {transaction.ticket_count} × {transaction.ticket_type}
              <small>{formatMoney(transaction.unit_price)} each</small>
            </dd>
          </div>
          <div>
            <dt>Reference</dt>
            <dd className="font-mono text-[11px]">
              {transaction.transaction_reference}
            </dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>{formatDate(transaction.created_at)}</dd>
          </div>
          <div>
            <dt>Completed</dt>
            <dd>
              {transaction.completed_at
                ? formatDate(transaction.completed_at)
                : "Not completed"}
            </dd>
          </div>
        </dl>
        {transaction.transaction_status === 5 && (
          <p className={`${adminFeedbackError} mt-4`}>
            This payment requires manual review.
            {transaction.review_reason
              ? ` ${transaction.review_reason}`
              : " Confirm the payment with your payment provider before taking further action."}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            className={adminSecondaryButton}
            to={`/admin/tickets?${new URLSearchParams({ search: transaction.transaction_reference })}`}
          >
            Find order tickets <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Modal>
  );
}
