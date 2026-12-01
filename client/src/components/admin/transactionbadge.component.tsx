import { StatusBadge } from "./statusbadge.component";

export function TransactionBadge({ status }: { status: number }) {
  const labels: Record<number, string> = {
    1: "Pending",
    2: "Failed",
    3: "Paid",
    4: "Refunded",
    5: "Needs review",
  };
  return (
    <StatusBadge
      tone={
        status === 3
          ? "good"
          : status === 2
            ? "danger"
            : status === 1 || status === 5
              ? "warning"
              : "neutral"
      }
    >
      {labels[status] || "Unknown"}
    </StatusBadge>
  );
}
