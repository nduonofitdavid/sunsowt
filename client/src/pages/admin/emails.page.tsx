import Reveal from "../../components/reveal.component";
import { useState } from "react";
import { Play, RefreshCw, RotateCcw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useApiResource } from "../../hooks/useApiResource";
import { errorMessage, formatDate } from "../../lib/api";
import { adminMutation, adminQuery } from "../../lib/admin-api";
import type { EmailNotification } from "../../lib/admin-api";
import { adminButton, adminHint, adminInput, adminPanel, adminSecondaryButton, adminTable, adminTableWrap, adminTextLink, } from "../../lib/admin-styles";
import { ConfirmAction, Feedback, PageHeading, Pagination, ResourceState, SearchForm, StatusBadge, } from "../../components/admin";

const pageSize = 20;
type NotificationPage = {
  total: number;
  offset: number;
  limit: number;
  notifications: EmailNotification[];
};

export default function EmailsPage() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [state, setState] = useState(params.get("state") || "");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<EmailNotification | null>(null);
  const [busy, setBusy] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [error, setError] = useState("");
  const [retryError, setRetryError] = useState("");
  const [success, setSuccess] = useState("");
  const resource = useApiResource<NotificationPage>(
    adminQuery("notifications", { search, state, offset, limit: pageSize }),
  );
  const retry = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setRetryError("");
    setSuccess("");
    try {
      await adminMutation(`notifications/${selected.id}/retry`);
      setSuccess("Email queued for another delivery attempt.");
      setSelected(null);
      resource.reload();
    } catch (error) {
      setRetryError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  const dispatch = async () => {
    if (dispatching) return;
    setDispatching(true);
    setError("");
    setSuccess("");
    try {
      await adminMutation("notifications/dispatch");
      setSuccess(
        "Pending email processing started. Refresh shortly to see the latest status.",
      );
      resource.reload();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setDispatching(false);
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="Keep your guests in the loop"
        title="Email delivery"
        description="Monitor ticket and account emails, and retry failed sends."
      >
        <button
          type="button"
          className={adminSecondaryButton}
          disabled={resource.loading}
          onClick={resource.reload}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
        <button
          type="button"
          className={adminButton}
          disabled={dispatching}
          onClick={() => void dispatch()}
        >
          <Play size={15} aria-hidden="true" />
          {dispatching ? "Starting…" : "Process pending"}
        </button>
      </PageHeading>
      <Feedback error={error} success={success} />
      <Reveal delay={0.08} className={adminPanel}>
        <SearchForm
          placeholder="Search recipients or subjects…"
          onSearch={(value) => {
            setSearch(value);
            setOffset(0);
          }}
        >
          <label className="sr-only" htmlFor="delivery-state-filter">
            Delivery status
          </label>
          <select
            className={adminInput}
            id="delivery-state-filter text-sm"
            value={state}
            onChange={(event) => {
              setState(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All messages</option>
            <option value="pending">Pending</option>
            <option value="sent">Sent to provider</option>
            <option value="failed">Failed</option>
          </select>
        </SearchForm>
        <ResourceState
          {...resource}
          onRetry={resource.reload}
          empty={!resource.data?.notifications.length}
          emptyTitle="No emails found"
          emptyMessage={
            state || search
              ? "Try another recipient or status."
              : "Account and ticket notifications will appear here."
          }
        >
          <div className={adminTableWrap}>
            <table className={adminTable}>
              <thead>
                <tr>
                  <th>Message / recipient</th>
                  <th>Status</th>
                  <th>Attempts</th>
                  <th>Created</th>
                  <th>
                    <span className="sr-only">Retry email</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {resource.data?.notifications.map((notification) => (
                  <tr key={notification.id}>
                    <td data-label="Message">
                      <strong>{notification.subject}</strong>
                      <span>{notification.to_email}</span>
                    </td>
                    <td data-label="Status">
                      <StatusBadge
                        tone={
                          notification.state === "sent"
                            ? "good"
                            : notification.state === "failed"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {notification.state === "sent"
                          ? "Sent to provider"
                          : notification.state === "failed"
                            ? "Failed"
                            : "Pending"}
                      </StatusBadge>
                      <span>
                        {notification.sent_at
                          ? formatDate(notification.sent_at)
                          : notification.state === "pending"
                            ? `Available: ${formatDate(notification.available_at)}`
                            : ""}
                      </span>
                    </td>
                    <td data-label="Attempts">{notification.attempts}</td>
                    <td data-label="Created">
                      {formatDate(notification.created_at)}
                    </td>
                    <td data-label="Action">
                      {notification.state === "failed" ? (
                        <button
                          type="button"
                          className={adminTextLink}
                          onClick={() => {
                            setSelected(notification);
                            setRetryError("");
                          }}
                        >
                          <RotateCcw size={15} aria-hidden="true" />
                          Retry
                        </button>
                      ) : (
                        <span className="text-subtle">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ResourceState>
        <Pagination
          offset={offset}
          size={pageSize}
          count={resource.data?.notifications.length || 0}
          total={resource.data?.total}
          onChange={setOffset}
          loading={resource.loading}
        />
      </Reveal>
      <p className={`${adminHint} -mt-2.5`}>
        “Sent to provider” means Mailgun accepted the message. Final delivery
        depends on the recipient’s mail server.
      </p>
      {selected && (
        <ConfirmAction
          title="Retry this email?"
          description={`“${selected.subject}” will be queued again for ${selected.to_email}.`}
          confirmLabel="Queue retry"
          busy={busy}
          error={retryError}
          onConfirm={() => void retry()}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
