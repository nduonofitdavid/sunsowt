# Backend and account flow changes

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
- Reformatted Python with two spaces and configured Ruff accordingly; removed obsolete SMTP/ARQ worker infrastructure. Mailgun delivery is deferred.
- Added sign-in/registration, a protected account area with ticket and purchase history, private QR viewing/downloads, live event browsing/checkout, payment verification, and explicit staff check-in. Existing archive content and page styling are preserved.

## Verification status

- The frontend was unchanged by this PostgreSQL update; its preceding TypeScript/Vite production build passed. No frontend tests were added.
- Current configuration and image-validation checks pass without a database: 20 passed, 116 PostgreSQL-dependent tests skipped because `TEST_DATABASE_URL` is unavailable. Ruff lint and two-space formatting checks pass for the PostgreSQL changes.
- The schema was executed with PostgreSQL 15's native standalone backend: all 10 application tables, UUID/JSON/timezone-aware types, integer audit actions, row-lock SQL, record-preserving deactivation, and row-security SQL passed.
- Connected PostgreSQL migrations, API requests, and concurrent transactions remain unverified. The environment denies both TCP and Unix database listeners even after approved execution. The user-provided Supabase variable is not injected into this tool process; no environment file was opened.
- Pytest is run from an existing cached installation because registry DNS still blocks downloading dev dependencies. SlowAPI and Psycopg2 are installed.
- Earlier isolated payment/security checks passed before the database transition; these do not substitute for the new PostgreSQL integration suite.
- No Supabase database, local application data, live payment service, or email provider was modified/contacted.
