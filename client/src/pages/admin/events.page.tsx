import Reveal from "../../components/reveal.component";
import { useState } from "react";
import { CalendarDays, Images, Pencil, Plus, Settings2, Square } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useApiResource } from "../../hooks/useApiResource";
import { errorMessage, formatDate, formatMoney } from "../../lib/api";
import { adminMutation, adminQuery } from "../../lib/admin-api";
import type {
  AdminEvent,
  EventCategory,
  TicketCategory,
} from "../../lib/admin-api";
import { ConfirmAction, Feedback, Modal, PageHeading, Pagination, ResourceState, SearchForm, StatusBadge, } from "../../components/admin";
import EventForm from "../../components/admin/eventform.component";
import EventCategories from "../../components/admin/eventcategories.component";
import EventPhotoLibrary from "../../components/admin/eventphotolibrary.component";
import { useNow } from "../../hooks/useNow";
import { adminButton, adminFeedbackError, adminFeedbackWarning, adminHint, adminIconButton, adminInput, adminPanel, adminSecondaryButton, adminTable, adminTableWrap, adminTextLink, } from "../../lib/admin-styles";

const pageSize = 15;

export default function EventsPage() {
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<AdminEvent | "new" | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [photoEvent, setPhotoEvent] = useState<AdminEvent | null>(null);
  const [disabling, setDisabling] = useState<AdminEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const events = useApiResource<AdminEvent[]>(
    adminQuery("events", {
      title: search,
      event_type: category,
      offset,
      limit: pageSize,
    }),
  );
  const eventTypes = useApiResource<EventCategory[]>(
    "/admin/events/event-types",
    { maxAge: 60_000 },
  );
  const focusedId = params.get("event");
  const listedEvent = events.data?.find((event) => event.id === focusedId);
  const focused = useApiResource<AdminEvent>(
    focusedId && !editing && !listedEvent && !events.loading
      ? `/admin/events/${encodeURIComponent(focusedId)}`
      : null,
  );
  const formEvent = editing === "new" ? null : editing || listedEvent || focused.data;
  const formOpen = Boolean(editing || formEvent);
  const ticketTypes = useApiResource<TicketCategory[]>(
    formOpen || categoriesOpen ? "/admin/events/ticket-types" : null,
    { maxAge: 60_000 },
  );
  const focusedLoading = Boolean(focusedId && !editing && !listedEvent && (events.loading || focused.loading));
  const closeForm = () => {
    setEditing(null);
    if (focusedId) setParams({}, { replace: true });
  };
  const reloadCategories = () => {
    if (eventTypes.error) eventTypes.reload();
    if (ticketTypes.error) ticketTypes.reload();
  };
  const disable = async () => {
    if (!disabling || busy) return;
    setBusy(true);
    setActionError("");
    try {
      await adminMutation(`events/${disabling.id}/disable`, undefined, "PATCH");
      setSuccess(`“${disabling.title}” is now disabled.`);
      setDisabling(null);
      events.reload();
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  const typesLoading = eventTypes.loading || ticketTypes.loading;
  const typesError = eventTypes.error || ticketTypes.error;
  return (
    <>
      <PageHeading
        eyebrow="Make it a night"
        title="Events"
        description="Plan, publish, and manage the experiences your guests come for."
      >
        <button
          type="button"
          className={adminSecondaryButton}
          onClick={() => setCategoriesOpen(true)}
        >
          <Settings2 size={16} aria-hidden="true" />
          Categories
        </button>
        <button
          type="button"
          className={adminButton}
          disabled={eventTypes.loading || Boolean(eventTypes.error) || !eventTypes.data?.length}
          onClick={() => {
            setEditing("new");
            setSuccess("");
          }}
        >
          <Plus size={17} aria-hidden="true" />
          Create event
        </button>
      </PageHeading>
      <Feedback success={success} />
      {eventTypes.error && (
        <div className={adminFeedbackError} role="alert">
          {eventTypes.error}{" "}
          <button className={adminTextLink} onClick={reloadCategories}>
            Reload categories
          </button>
        </div>
      )}
      {!typesLoading &&
        !typesError &&
        (!eventTypes.data?.length || (ticketTypes.data && !ticketTypes.data.length)) && (
          <div className={`${adminFeedbackWarning} flex-wrap items-center! p-4 sm:px-5 [&>div]:min-w-0 [&>div]:flex-1 [&_strong]:font-display [&_strong]:text-sm [&_strong]:font-medium [&_p]:mt-1 [&_p]:text-xs [&_p]:leading-relaxed`}>
            <CalendarDays size={20} aria-hidden="true" />
            <div>
              <strong>Set the stage first</strong>
              <p>
                Create an event category and ticket type to start publishing
                events.
              </p>
            </div>
            <button
              className={adminSecondaryButton}
              onClick={() => setCategoriesOpen(true)}
            >
              Set up
            </button>
          </div>
        )}
      {focused.error && (
        <div className={adminFeedbackError} role="alert">
          {focused.error}{" "}
          <button
            className={adminTextLink}
            onClick={() => setParams({}, { replace: true })}
          >
            Dismiss
          </button>
        </div>
      )}
      {focusedLoading && (
        <p className={adminHint} role="status">
          Opening event details…
        </p>
      )}
      <Reveal delay={0.08} className={`${adminPanel} overflow-hidden`}>
        <SearchForm
          placeholder="Search event names…"
          onSearch={(value) => {
            setSearch(value);
            setOffset(0);
          }}
        >
          <label className="sr-only" htmlFor="event-category-filter">
            Event category
          </label>
          <select
            id="event-category-filter"
            className={adminInput}
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All categories</option>
            {eventTypes.data?.map((type) => (
              <option value={type.name} key={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </SearchForm>
        <ResourceState
          {...events}
          onRetry={events.reload}
          empty={!events.data?.length}
          emptyTitle="No events found"
          emptyMessage={
            search || category
              ? "Try another name or category."
              : "Create your first event and give your guests something to look forward to."
          }
        >
          <div className={adminTableWrap}>
            <table className={adminTable}>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date & venue</th>
                  <th>Tickets</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {events.data?.map((event) => (
                  <tr key={event.id}>
                    <td data-label="Event">
                      <div className="flex min-w-0 max-w-[330px] items-center gap-3 sm:min-w-[180px] [&_strong]:block [&_strong]:font-display [&_strong]:text-sm [&_strong]:font-medium [&_span]:mt-1 [&_span]:block [&_span]:text-xs [&_span]:text-subtle">
                        <img
                          className="h-[53px] w-[49px] shrink-0 rounded-lg bg-surface-muted object-cover"
                          src={event.image_path}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <strong>{event.title}</strong>
                          <span>
                            {event.event_type}
                            {event.is_featured_event ? " · Featured" : ""}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Date & venue" className="max-md:col-span-2">
                      <strong>{formatDate(event.start_date)}</strong>
                      <span>{event.location}</span>
                    </td>
                    <td data-label="Tickets">
                      <strong>
                        {event.ticket_count.toLocaleString()} capacity
                      </strong>
                      <span>
                        {event.prices.length
                          ? `From ${formatMoney(Math.min(...event.prices.map((price) => price.price)))}`
                          : "No prices set"}
                      </span>
                    </td>
                    <td data-label="Status" className="max-md:col-start-1">
                      <StatusBadge
                        tone={
                          !event.is_active
                            ? "neutral"
                            : new Date(event.end_date).getTime() < now
                              ? "neutral"
                              : "good"
                        }
                      >
                        {!event.is_active
                          ? "Disabled / draft"
                          : new Date(event.end_date).getTime() < now
                            ? "Ended"
                            : "Live"}
                      </StatusBadge>
                    </td>
                    <td data-label="Actions" className="max-md:self-end">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          className={`${adminSecondaryButton} gap-1.5 px-3 text-xs`}
                          title={`Manage photos for ${event.title}`}
                          aria-label={`Manage photos for ${event.title}`}
                          onClick={() => {
                            setPhotoEvent(event);
                            setSuccess("");
                          }}
                        >
                          <Images size={16} aria-hidden="true" />
                          Photos
                        </button>
                        <button
                          type="button"
                          className={adminIconButton}
                          title={`Edit ${event.title}`}
                          aria-label={`Edit ${event.title}`}
                          disabled={eventTypes.loading || Boolean(eventTypes.error)}
                          onClick={() => {
                            closeForm();
                            setEditing(event);
                          }}
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className={adminIconButton}
                          title={`Disable ${event.title}`}
                          aria-label={`Disable ${event.title}`}
                          disabled={!event.is_active}
                          onClick={() => {
                            setDisabling(event);
                            setActionError("");
                          }}
                        >
                          <Square size={15} aria-hidden="true" />
                        </button>
                      </div>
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
          count={events.data?.length || 0}
          onChange={setOffset}
          loading={events.loading}
        />
      </Reveal>
      {formOpen && (typesLoading || typesError) && (
        <Modal title="Event setup" description="Loading categories and ticket types." onClose={closeForm}>
          <ResourceState loading={typesLoading} error={typesError} onRetry={reloadCategories}>{null}</ResourceState>
        </Modal>
      )}
      {formOpen && !typesLoading && !typesError && (
        <EventForm
          key={formEvent?.id || "new"}
          event={formEvent || null}
          eventTypes={eventTypes.data || []}
          ticketTypes={ticketTypes.data || []}
          onClose={closeForm}
          onSaved={() => {
            setSuccess(
              formEvent
                ? "Event updated successfully."
                : "Event created successfully.",
            );
            closeForm();
            events.reload();
          }}
        />
      )}
      {photoEvent && (
        <EventPhotoLibrary
          key={photoEvent.id}
          event={photoEvent}
          onClose={() => setPhotoEvent(null)}
          onSaved={() => {
            setSuccess(`Photo library updated for “${photoEvent.title}”.`);
            setPhotoEvent(null);
            events.reload();
          }}
        />
      )}
      {categoriesOpen && (
        <EventCategories
          eventTypes={eventTypes.data || []}
          ticketTypes={ticketTypes.data || []}
          loading={typesLoading}
          loadError={typesError}
          onRetry={reloadCategories}
          onClose={() => setCategoriesOpen(false)}
          onSaved={(kind) => kind === "event" ? eventTypes.reload() : ticketTypes.reload()}
        />
      )}
      {disabling && (
        <ConfirmAction
          title="Disable this event?"
          description={`“${disabling.title}” will be hidden from guests and new bookings will stop. Existing tickets, payments, and event history are retained.`}
          confirmLabel="Disable event"
          danger
          busy={busy}
          error={actionError}
          onConfirm={() => void disable()}
          onClose={() => setDisabling(null)}
        />
      )}
    </>
  );
}
