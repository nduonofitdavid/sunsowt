import { useState } from "react";
import { ShieldCheck, UserRoundCheck, UserRoundX } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useApiResource } from "../../hooks/useApiResource";
import { errorMessage, formatDate } from "../../lib/api";
import { adminMutation, adminQuery } from "../../lib/admin-api";
import type { AdminCustomer } from "../../lib/admin-api";
import { adminInput, adminPanel, adminTable, adminTableWrap, adminTextLink, } from "../../lib/admin-styles";
import { ConfirmAction, Feedback, PageHeading, Pagination, ResourceState, SearchForm, StatusBadge, } from "../../components/admin";

const pageSize = 20;

export default function CustomersPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<AdminCustomer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const resource = useApiResource<AdminCustomer[]>(
    adminQuery("users", {
      email,
      is_disabled: status,
      offset,
      limit: pageSize,
    }),
  );
  const changeStatus = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    try {
      await adminMutation(
        selected.is_disabled
          ? `users/${selected.id}/restore`
          : `users/disable-user/${selected.id}`,
      );
      setSuccess(
        `${selected.firstname}’s account has been ${selected.is_disabled ? "restored" : "disabled"}.`,
      );
      setSelected(null);
      resource.reload();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="The people make the night"
        title="Customers"
        description="Look after your community and manage account access."
      >
        <span className="hidden max-w-66 items-start gap-2 text-[10px] leading-relaxed text-subtle min-[1181px]:flex">
          <ShieldCheck
            size={17}
            className="mt-0.5 shrink-0 text-[#9c6a42]"
            aria-hidden="true"
          />
          Account changes keep orders and ticket history intact.
        </span>
      </PageHeading>
      <Feedback success={success} />
      <div className={adminPanel}>
        <SearchForm
          placeholder="Find an exact customer email…"
          onSearch={(value) => {
            setEmail(value.toLowerCase());
            setOffset(0);
          }}
        >
          <label className="sr-only" htmlFor="customer-status-filter">
            Account status
          </label>
          <select
            className={adminInput}
            id="customer-status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All accounts</option>
            <option value="false">Active accounts</option>
            <option value="true">Disabled accounts</option>
          </select>
        </SearchForm>
        <ResourceState
          {...resource}
          onRetry={resource.reload}
          empty={!resource.data?.length}
          emptyTitle="No accounts found"
          emptyMessage={
            email || status
              ? "Check the full email address or try another account status."
              : "Your community starts with the first guest account."
          }
        >
          <div className={adminTableWrap}>
            <table className={adminTable}>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Account action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {resource.data?.map((customer) => (
                  <tr key={customer.id}>
                    <td data-label="Customer">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#edf0e3] font-display text-[11px] font-semibold text-[#76895b]"
                          aria-hidden="true"
                        >
                          {customer.firstname.charAt(0)}
                          {customer.lastname.charAt(0)}
                        </span>
                        <div className="min-w-0">
                          <strong className="block text-xs font-medium">
                            {customer.firstname} {customer.lastname}
                            {customer.id === user?.id ? " (you)" : ""}
                          </strong>
                          <span className="mt-1 block text-[10px] text-subtle [overflow-wrap:anywhere]">
                            {customer.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Role">
                      {customer.is_admin ? "Administrator" : "Customer"}
                    </td>
                    <td data-label="Joined">
                      {formatDate(customer.date_created)}
                    </td>
                    <td data-label="Status">
                      <StatusBadge
                        tone={customer.is_disabled ? "neutral" : "good"}
                      >
                        {customer.is_disabled ? "Disabled" : "Active"}
                      </StatusBadge>
                    </td>
                    <td data-label="Action">
                      <button
                        type="button"
                        className={`${adminTextLink} ${customer.is_disabled ? "" : "text-[#a84132]! dark:text-red-300! dark:hover:text-red-200! hover:text-[#873328]!"}`}
                        disabled={customer.id === user?.id}
                        onClick={() => {
                          setSelected(customer);
                          setError("");
                          setSuccess("");
                        }}
                      >
                        {customer.is_disabled ? (
                          <UserRoundCheck size={16} aria-hidden="true" />
                        ) : (
                          <UserRoundX size={16} aria-hidden="true" />
                        )}
                        {customer.is_disabled ? "Restore" : "Disable"}
                      </button>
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
          count={resource.data?.length || 0}
          onChange={setOffset}
          loading={resource.loading}
        />
      </div>
      {selected && (
        <ConfirmAction
          title={
            selected.is_disabled
              ? "Restore this account?"
              : "Disable this account?"
          }
          description={
            selected.is_disabled
              ? `${selected.firstname} ${selected.lastname} will be able to sign in again. They will need to start a new session.`
              : `${selected.firstname} ${selected.lastname} will lose account access and existing sessions will be revoked. Their purchases and tickets are retained.`
          }
          confirmLabel={
            selected.is_disabled ? "Restore account" : "Disable account"
          }
          danger={!selected.is_disabled}
          busy={busy}
          error={error}
          onClose={() => setSelected(null)}
          onConfirm={() => void changeStatus()}
        />
      )}
    </>
  );
}
