# Backend and account flow changes

## Group purchases and guest passes (2026-12-02)

- Replaced individual dashboard cards with one card per purchase, showing quantity
  and entry status. Added order management and a single payment-success action.
- Added optional per-ticket guest delivery at checkout and later assignment.
  Blank guest emails keep passes with the buyer; legacy purchase inputs work.
- Group orders queue one buyer confirmation and separate guest QR emails.
  Recipient invitations require a signed link and a matching authenticated email.
  Received-ticket views exclude buyer finances and other recipients.
- Added revision checks for invitations, queued deliveries, QR previews, and
  atomic admission. Previously delivered codes stop working after reassignment.
- Added migration `0007_ticket_recipients`, rate-limited assignment/claim routes,
  and focused backend regressions. Apply migrations before restarting the API.
- Validation: frontend lint, TypeScript, and the production build pass. Backend
  reports 114 passed and 131 database-dependent tests skipped; changed Python
  passes Ruff. No frontend tests or live provider/database operations were run.

## Dynamic event photo library (2026-12-02)

- Added independent admin album updates, with the same photo validation as event
  creation, a row lock, an atomic audit record, and an explicit request limit.
- Added a paginated, searchable public album catalogue and dynamic category names.
  Only active events with photos appear; dates and ticket pricing do not restrict
  albums, and upcoming albums remain accessible before ticket sales begin.

## Event galleries and public archive (2026-12-02)

- Added ordered event photo galleries, with up to 12 validated image URLs,
  admin upload previews/progress, and galleries below the public ticket section.
  Existing photos are preserved when older edit clients omit the gallery field.
- Added the paginated public past-event catalogue. Published completed events
  retain their pages and photos; checkout stays closed after an event ends.
  Disabled events remain hidden and retain their records.
- Added migration `0006_event_gallery` and a startup check for the new JSONB
  column. Apply migrations before restarting the API.
- Updated the hero to the supplied background, distributed new photos across
  the website, generated small WebP derivatives, removed decorative orange dot
  labels, and restored mobile story stacking with reduced-motion/short-screen
  fallbacks. Existing original photographs are retained.

## Event covers and compact emails (2026-12-01)

- Added an admin-only, rate-limited event image upload endpoint. Covers are
  checked for decoded JPEG/PNG/WebP content, capped at 5 MiB, stripped of
  metadata, and resized before Cloudinary upload. Upload work runs in a worker
  without holding a database connection; the event stores the returned HTTPS URL.
- Rebuilt all nine email templates around a compact shared branded layout with
  reusable details, actions, and private inline ticket QR codes. Plain-text
  alternatives retain the message's actual action links and omit hidden previews.
- Updated frontend event forms to upload selected files and retain existing
  covers on edits. Ticket selectors show the short ticket type name. Shared
  success/error feedback now uses black backgrounds in dark theme.
- Replaced theme dropdowns with sun/moon controls, connected enquiries to
  prefilled email drafts, and corrected route titles and missing-resource views.
- Verification: frontend ESLint, TypeScript, and production build pass; backend
  checks report 73 passed and 125 PostgreSQL-dependent tests skipped. Changed
  Python passes Ruff. No frontend tests, live provider calls, or database writes.

## Request handling and email follow-up (2026-12-01)

- Switched to SlowAPI's official ASGI middleware and added browser-visible
  `Server-Timing` measurements covering application processing and rate limits.
- Removed mail background tasks from read-only requests. Provider work now uses
  asyncio's executor instead of sharing AnyIO worker tokens with request handlers.
- Moved ticket QR reads/generation out of the event loop. Profile database checks
  and writes run in workers, and hashing/image uploads no longer hold a database
  connection open. Payment routes also return database connections to the pool
  before waiting for Paystack's external response.
- Simplified account totals into separate purchase and ticket aggregate queries,
  preserving per-order spending and distinct-event attendance.
- Unified purchased/resent/reissued ticket email dates with Lagos time and removed
  stray Markdown fences from five existing templates.
- Added focused middleware, post-commit scheduling, template rendering, and time
  conversion regressions without contacting Supabase or Mailgun.

## Mailgun and administrator operations (2026-11-30)

- Implemented Mailgun HTTP delivery using the provided settings, trusted US/EU endpoints, a redacted API key, branded autoescaped HTML, plain text, and private inline/downloadable ticket QR images.
- Connected committed notification intent to response background tasks and a bounded periodic dispatcher. PostgreSQL leases support concurrent instances; transient API failures retry up to six times, permanent failures remain visible, and sent context is cleared. No ARQ worker or Redis email queue was added.
- Suppressed expired/superseded reset links and unusable ticket emails. Invalid historical recipients cannot roll back account, payment, or ticket changes. Corrected template placeholders and the missing reissue email.
- Added a migration for delivery claims, terminal failures, and Mailgun acceptance receipts while retaining the existing user-created migration chain.
- Built `/admin` with a separate responsive Sunsowt workspace: real overview figures, event and pricing management, explicit ticket check-in/revoke/reissue, purchases, customer disable/restore, and email status/retry/dispatch. API routes require active administrator authorization; lists omit secret notification context.
- Added frontend password recovery and ticket resend, role-aware sign-in, and server-verified administrator access. Fixed existing React hook/export lint findings and kept dashboard code out of the initial public-page bundle.
- Released request database sessions before background provider requests to avoid holding scarce connections. Added sender/endpoint/origin validation and frontend referrer protection for password links.
- Added backend Docker packaging and deployment/integration instructions in the root `DEPLOYMENT.md`. The user will deploy the backend; no live deployment or production migration was performed.
- Verification: frontend TypeScript/Vite build and ESLint pass; changed Python passes Ruff. Backend checks: 44 passed, 123 PostgreSQL-dependent tests skipped. Mailgun calls were mocked. Browser preview and Docker image execution were blocked by environment permissions.

## Supabase startup connectivity (2026-11-30)

- Diagnosed the supplied startup traceback as an unreachable IPv6 route to the direct Supabase endpoint, before authentication or schema inspection.
- Added `SUPABASE_CONNECTION_STRING` as a higher-priority connection override for the API and Alembic; the existing direct-setting name remains supported. This lets IPv4-only deployments use the exact Session pooler URL from Supabase Connect.
- Added credential-safe startup/migration diagnostics for network, DNS, authentication, timeout, and other connection failures. Startup schema inspection now shares one connection.
- Preserved the configured `app/.env` loading behavior, documented it, and explicitly disabled environment-file loading in tests.
- Validation: 30 tests passed, 116 database-dependent tests skipped; lint and formatting checks pass for changed Python files. No live Supabase connection or migration was performed. Updating the deployment's connection URL remains necessary.

## Supabase PostgreSQL and event lifecycle update (2026-11-30)

- Replaced all runtime SQLite configuration, file initialization, PRAGMAs, and locking branches with Supabase PostgreSQL using the required `SUPABASE_DIRECT_CONNECTION_STRING`.
- Normalized direct PostgreSQL URL schemes to Psycopg2, defaulted to TLS, preserved escaped credentials/connection options, bounded connection pooling/timeouts, and kept connection secrets out of configuration/error output.
- Added PostgreSQL migrations for timezone-aware timestamps, event creator/full-state fields, and event audit records. Corrected PostgreSQL boolean backfills in the earlier migration.
- Enabled row-level security and removed anonymous/authenticated Data API table access for the server-owned application schema. Authorization continues through the FastAPI routes.
- Implemented canonical administrator event disabling and made legacy delete URLs safe aliases. Events and all associated prices, tickets, payments, and audit history are retained.
- Made create/edit/price-change/disable audits atomic with their event mutations; duplicate disable calls record only one transition.
- Fixed static admin event/ticket-type routes being shadowed by the UUID route and applied validated pagination consistently.
- Converted database tests to isolated PostgreSQL schemas using only an explicit test URL; no production credentials or local environment files are read by tests.
- PostgreSQL configuration checks and a standalone native PostgreSQL schema check pass. Connected migration/API/concurrency tests remain unverified because the environment blocks database sockets and the Supabase credential is not injected into this process. Existing data and the Supabase project were not changed.

## Earlier backend/account implementation

## Authentication and accounts

- Missing-account login now returns a generic `401` instead of raising a database result error.
- JWT validation rejects missing/malformed subjects, missing expiry/type/version claims, invalid timestamps, unknown users, disabled users, and unset-password accounts. Invalid optional authentication can no longer silently become a guest request.
- New passwords use PBKDF2-SHA256; existing bcrypt hashes remain usable and are upgraded on login. Hash upgrades are conditional so a concurrent password change cannot be overwritten by a stale login.
- Access-token versions invalidate existing sessions after a password change, account disable, or logout. Login captures the verified version before committing, avoiding a token minted for a newer password version.
- Registration normalizes email addresses, trims names, validates passwords, handles uniqueness conflicts, and returns safe profile fields only.
- Reset links include the token. Tokens are stored hashed, expire in UTC, can be consumed only once, and invalidate old sessions. Delivery remains unavailable until Mailgun is connected.
- Profile password changes require the current password, validate the replacement, clear outstanding reset tokens, and guard against concurrent session changes.

## Rate limiting and request handling

- Replaced the custom limiter with SlowAPI, with default route limits and tighter login, signup, reset, checkout, profile, and ticket-download limits.
- Parameterized references/UUIDs share endpoint buckets. Spoofed forwarded-IP headers do not choose the client identity.
- Rate-limit responses expose retry headers; shared-storage errors fail closed with sanitized responses. Production requires shared counters; development can use memory storage.
- Bounded request bodies, constrained pagination, and validation errors that omit raw submitted input protect sensitive fields and avoid unbounded queries.
- Added private response caching rules, safe API error messages, narrow configured CORS origins, and a database health check.

## Events and administration

- Single-event lookup returns a proper `404`; event-type serialization consistently returns the type name and UTC timestamps.
- Public event queries include only active, current events with prices. Search wildcards are treated as text and pagination is validated.
- Event creation commits prices and the event together; invalid prices no longer leave partially created events.
- Event edits validate all ticket types, duplicate prices, date ranges, and capacity before committing. Sold or reserved ticket prices cannot be removed or changed.
- The original guarded deletion behavior is superseded by event disabling: every event and its dependent records are retained, including unused events.
- Every administrative route requires an active administrator. User responses omit password hashes and reset tokens; explicit false boolean filters work.
- Missing event/username ticket filters return no results. Guest purchases remain visible in transaction reports; invalid transaction statuses are rejected.
- Check-in, revoke, and reissue operations use conditional state changes and transactional audit history. Revoked, unpaid, used, inactive-event, and expired tickets cannot gain admission. Repeated and concurrent scans cannot admit the same ticket twice.
- Added a read-only administrator ticket preview for explicit staff confirmation before check-in.

## Purchases and tickets

- Inventory reservations serialize competing purchases, expire, and prevent sales beyond capacity. Provider requests run outside inventory locks using bounded async HTTP calls.
- Checkout snapshots buyer/attendee data locally and uses exact integer prices. Every purchased admission receives its own ticket, including multiple tickets sent to one email address.
- Webhooks verify the raw-body HMAC signature, validate payloads, and verify the transaction with Paystack. Amount, currency, and reference must match local records.
- Fulfilment atomically commits transaction state, all tickets, history, and pending notification intent. Repeated/concurrent callbacks cannot duplicate tickets or admissions.
- Provider metadata and email matches cannot determine account ownership. Guest receipt access requires an independent secret; authenticated orders require the owner.
- Authorized receipt verification reconciles pending payments even when a webhook is delayed. Late or inconsistent payments that cannot be safely allocated are marked for review with an administrator-visible reason.
- Fixed the broken My tickets response, added purchase history and individual ticket detail/download routes, and separated per-admission price from whole-order totals.
- Profile images are checked for size, real raster format, decoding, and dimensions before upload. Blocking image work and password hashing are offloaded; provider failures do not expose credentials.

## Application structure and user interface

- Standardized imports under `app.*`, centralized runtime configuration, removed import-time optional-service crashes, disabled SQL value logging, and initially enabled local database integrity checks; superseded by the PostgreSQL-only configuration above.
- Added repeatable, data-preserving Alembic migrations and documented production setup. Existing local application data was not modified.
- Reformatted Python with two spaces and configured Ruff accordingly; removed obsolete SMTP/ARQ worker infrastructure. Mailgun delivery is implemented in the update above.
- Added sign-in/registration, a protected account area with ticket and purchase history, private QR viewing/downloads, live event browsing/checkout, payment verification, and explicit staff check-in. Existing archive content and page styling are preserved.

## Verification status

- The current frontend TypeScript/Vite production build and ESLint pass. No frontend tests were added.
- Configuration, image validation, middleware, profile validation, and mocked Mailgun checks pass without a database: 66 passed, 125 PostgreSQL-dependent tests skipped because `TEST_DATABASE_URL` is unavailable. Ruff lint and two-space formatting checks pass for changed Python files.
- During the earlier database transition, PostgreSQL 15's native standalone backend verified the original 10 application tables, UUID/JSON/timezone-aware types, integer audit actions, row-lock SQL, record-preserving deactivation, and row-security SQL. That check does not cover the new Mailgun migration.
- Connected PostgreSQL migrations, API requests, and concurrent transactions remain unverified. The environment denies both TCP and Unix database listeners even after approved execution. The user-provided Supabase variable is not injected into this tool process; no environment file was opened.
- Pytest is run from an existing cached installation because registry DNS still blocks downloading dev dependencies. SlowAPI and Psycopg2 are installed.
- Earlier isolated payment/security checks passed before the database transition; these do not substitute for the new PostgreSQL integration suite.
- No Supabase database, local application data, live payment service, or email provider was modified/contacted.
