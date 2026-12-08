# Sunsowt API

Supabase PostgreSQL, FastAPI, and SQLModel backend for event management, authenticated accounts, ticket purchases, and admission. Python uses two spaces per indentation level, enforced by Ruff.

## Local setup

Run commands from `server/` with Python 3.13 or newer:

```sh
uv sync --group dev
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

The frontend development server proxies `/api` to `http://127.0.0.1:8000`. In production, route `/api` to this service or configure the frontend's `VITE_API_BASE_URL` at build time. API documentation is available at `/docs`; `/health` checks database connectivity.

Settings read `app/.env` relative to the application directory, regardless of the working directory; process environment values take precedence. `HHIKER_ENV_FILE` can select another file, or an empty value disables file loading. Tests disable it and use synthetic configuration. A Supabase PostgreSQL connection URL is required; there is no local-file database or `DATABASE_URL` fallback. Optional payment and image credentials are not required to start the API.

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `ENVIRONMENT` | `development`, `test`, or `production` | `development` |
| `SECRET_KEY` | Persistent JWT signing secret, at least 32 characters | Generated for development; required in production |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access-token lifetime | `60` |
| `SUPABASE_CONNECTION_STRING` | Supabase PostgreSQL URL; overrides the legacy setting below | Required unless legacy setting is supplied |
| `SUPABASE_DIRECT_CONNECTION_STRING` | Existing connection setting, accepts a direct or Session pooler URL | Used when `SUPABASE_CONNECTION_STRING` is unset |
| `HHIKER_ENV_FILE` | Settings file path; an empty value disables dotenv loading | `app/.env` relative to the application directory |
| `DATABASE_POOL_SIZE` | Reusable database connections per API process | `5` |
| `DATABASE_MAX_OVERFLOW` | Additional connections allowed during bursts | `5` |
| `DATABASE_CONNECT_TIMEOUT_SECONDS` | Database connection timeout | `10` |
| `FRONTEND_HOST` | Frontend origin and link base; `FRONTEND_URL` remains an alias | `http://localhost:5173` |
| `CORS_ORIGINS` | JSON array of allowed frontend origins | The configured frontend origin |
| `RATE_LIMIT_STORAGE_URI` | SlowAPI storage URI | `memory://` |
| `RATE_LIMIT_REQUESTS` | Default requests per client and endpoint per minute | `120` |
| `RATE_LIMIT_ENABLED` | Toggle local rate limiting | `true` |
| `PAYSTACK_SECRET_KEY` | Server-side Paystack key; `PAYSTACK_TEST_SECRET` remains an alias | Unset; checkout returns `503` |
| `PAYMENT_RESERVATION_MINUTES` | How long pending orders hold inventory | `30` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional profile image upload integration | Unset |
| `ADMIN_USER` | Optional JSON bootstrap account with `firstname`, `lastname`, `username`, `email`, `password` | Unset; no automatic admin required |
| `MAILGUN_API_KEY` | Private sending API key | Unset; email sending disabled |
| `MAILGUN_SANDBOX_DOMAIN` | Mailgun sending domain; `MAILGUN_DOMAIN` takes precedence for a custom domain | Unset |
| `MAILGUN_BASE_URL` | Official US or EU Mailgun API URL | `https://api.mailgun.net` |
| `EMAILS_FROM_EMAIL`, `EMAILS_FROM_NAME` | Optional sender identity | `postmaster@<domain>`, `Sunsowt` |
| `MAILGUN_BACKGROUND_DISPATCH` | Drain due mail inside a persistent web process | `true` |
| `MAILGUN_POLL_SECONDS` | Delay between outbox batches | `30` |
| `EMAIL_RESET_TOKEN_EXPIRE_HOURS` | Single-use password reset lifetime | `1` |

Production requires HTTPS for the frontend, a persistent secret, and enabled SlowAPI with a shared `redis://` or `rediss://` storage URI. Redis is used only for rate counters; there is no ARQ worker to run. Email work is stored in PostgreSQL and processed after responses and by a small periodic dispatcher. Memory counters are suitable for a single development process. When using a reverse proxy, configure Uvicorn's trusted proxy addresses to obtain the actual client IP; arbitrary forwarded headers are not trusted by application code.

PostgreSQL URLs use the installed Psycopg2 driver. SSL defaults to `sslmode=require`; stronger explicit verification settings are preserved, and production rejects TLS downgrade modes. Keep the connection pool within your Supabase connection allowance across all API workers.

Do not expose database credentials or Paystack keys to the client bundle. A development-generated signing key changes across restarts; configure a persistent secret to retain sessions.

## Supabase connection troubleshooting

`Network is unreachable` while connecting to an IPv6 address means the machine
cannot route traffic to that address. It happens before authentication and schema
inspection; increasing the connection timeout does not repair the network route.
Supabase direct endpoints normally use IPv6. For an IPv4-only network, use the
shared **Session pooler** on port **5432**, which retains the session behavior this
API uses. See [Supabase's connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres).

In the Supabase dashboard, click **Connect**, select **Session pooler**, and copy
the complete PostgreSQL URL into `SUPABASE_CONNECTION_STRING` in your settings.
Replace the password placeholder with the database password, percent-encoding
reserved URL characters. The existing `SUPABASE_DIRECT_CONNECTION_STRING` can
remain configured; the new override takes precedence for both the API and Alembic.
Alternatively, replace the URL in the existing setting.

Copy the actual hostname and username from that dialog. Shared poolers use a
project-qualified username such as `postgres.<project-ref>` and a different
hostname; neither can be fixed by just changing the direct connection's port.
Do not guess the pooler hostname from a region. Keep TLS enabled.

Once the URL is corrected, run the migration command above and restart the API.
Direct connections remain suitable on networks with working IPv6 or a configured
Supabase IPv4 add-on. A `Config file '/dev/null' not found` warning from SlowAPI
is separate from the database failure; the null configuration prevents SlowAPI
from independently loading dotenv files.

## Database upgrades

Run `uv run alembic upgrade head` against the intended Supabase project before starting the API. Migrations initialize the PostgreSQL schema, upgrade existing PostgreSQL application tables without dropping user or ticket records, add event ownership and audit records, and convert timestamps to `TIMESTAMP WITH TIME ZONE`. Existing naive timestamps are interpreted as UTC. Historical events with an unknown creator retain `created_by=NULL`; newly created events always record the authenticated administrator.

Application tables have row-level security enabled and client-role privileges revoked. The FastAPI server connects using its privileged PostgreSQL connection and enforces its own user/administrator authorization. The Supabase anonymous and authenticated Data API roles cannot query password hashes, ticket credentials, or purchase secrets directly. This application does not switch to Supabase Auth or expose the connection string to the frontend.

Schema upgrades run explicitly through Alembic in every environment. API startup validates required tables and columns but never creates database files or alters a schema automatically. Back up an existing PostgreSQL database before applying migrations. Data-bearing downgrades remain disabled; restore a verified backup if rollback is needed.

The migration changes the database backend and schema; it does not transfer data out of any old local database file. No Supabase project or existing application data was modified during this update. A data transfer, if needed, should be planned separately.

The legacy `Ticket.alread_used` column remains for compatibility. Account responses expose `already_used`. Pending legacy purchases without local attendee snapshots or secure guest verification secrets require administrator review.

## Group purchases and guest delivery

Apply migration `0007_ticket_recipients` with `uv run alembic upgrade head` before
restarting the API. It adds nullable verified recipient ownership and a delivery
revision to existing passes; existing tickets retain their purchase owner and QR.

Checkout still creates one single-use pass per admission, with a maximum of 20.
`POST /api/v1/payments/buy-ticket` accepts `delivery_mode` (`buyer` or `individual`)
and an optional `attendees` array matching `count`. Each entry accepts optional
`email`, `firstname`, and `lastname`; blank emails keep that pass with the buyer.
The original string/list `email` input remains supported. The server determines
prices and stores recipient details locally before payment initialization.

Group purchases send one buyer confirmation and an individual QR email to each
assigned guest. Buyer-held passes are available from the order; a single self
purchase still sends its QR directly. Individual guest emails include an expiring
invitation that can be accepted into an account with the same email. Possession
of the signed link is required; matching an email alone grants no access. The QR
in the email also works without account signup.

- `GET /api/v1/users/my-orders` paginates purchases, keeping every pass in the same
  group. `GET /api/v1/users/my-orders/{id}` returns the group and visible passes.
- `PATCH /api/v1/users/my-orders/{id}/tickets/{ticket_id}/recipient` assigns an
  unused, unclaimed pass. A null email returns it to the buyer. Each change
  invalidates previous invitations and QR revisions and queues the current pass.
- `POST /api/v1/users/claim-ticket` accepts `{ "token": "..." }` for the signed-in
  recipient. Guests can see only their accepted passes, without buyer finances,
  payment references, or other guests’ details.

The buyer retains order management and access to every purchased pass. Accepted
guest passes cannot be reassigned through self-service. Every code admits once,
regardless of whether the buyer or guest presents it. Revised QR codes include a
server signature, so changing the revision number cannot forge a replacement.
Revision checks also guard the atomic check-in update. Staff can explicitly use
manual admission after checking the guest; this override is recorded in ticket
history. Old queued email is suppressed after recipient
changes; an email already in flight may arrive with an invalidated code.

## Event disabling

`PATCH /api/v1/admin/events/{id}/disable` requires an administrator and sets `is_active=false`. Existing POST and DELETE `/api/v1/admin/events/delete/{id}` URLs are deprecated aliases for the same non-destructive action; all return HTTP `200`.

Disabling an event preserves its prices, tickets, purchases, creator, and audit records. It removes the event from public listings and blocks new bookings and admission while inactive. Account holders keep their historical ticket details; administrators retain access to the event. The status change and its `AdminAction.DISABLED` record commit together under a PostgreSQL row lock. Repeated or concurrent requests do not create duplicate disable records. Event creation, editing, and price changes also commit their audit entries in the same transaction.

## Event photo galleries

Administrators upload covers and gallery photos through `POST /api/v1/admin/events/upload-image`
using multipart `image`. Each JPEG, PNG, or WebP is decoded, sanitized, limited to 5 MiB,
and uploaded to Cloudinary. This authenticated endpoint allows 30 uploads per five minutes.
Event create/edit payloads accept an ordered `gallery_images` array of up to 12 unique
HTTP(S) image URLs. The public and admin event responses return the same ordered array.
An edit that omits the field keeps existing photos; an explicit empty array clears it.
`PATCH /api/v1/admin/events/{id}/gallery` accepts only `{ "gallery_images": [...] }`
so administrators can manage an album without resubmitting ticket prices or event
details. It requires admin access, allows 30 updates per five minutes, and commits
the album and audit record together under an event row lock. An empty array clears
the album; photos on disabled events can still be managed privately.
Disabling an event retains its gallery. Migration `0006_event_gallery` adds the JSONB
column and initializes existing events with an empty gallery; run the migration before
restarting the updated API.

`GET /api/v1/events/past` lists active, ended events newest first, with bounded
`offset`/`limit` pagination. Active past events remain accessible by ID with their
photos, including archived events without ticket prices. The upcoming catalogue
continues to exclude ended events, and payment validation rejects booking an ended
event. Disabled events remain private to administrators.

`GET /api/v1/events/library` returns active events with nonempty galleries across
all dates, newest event first. It accepts `title`/`event_type` text filters and bounded
`offset`/`limit` pagination (default 24, maximum 100). Albums do not require ticket
prices; an active upcoming event with photos can also be opened by ID before sales
begin. `GET /api/v1/events/library/categories` returns sorted category names drawn
only from these published albums. Clearing an album or disabling its event removes
it from the public photo library.

## Account and ticket flow

1. Register with `POST /api/v1/auth/sign-up`, then sign in with the OAuth form endpoint `POST /api/v1/auth/login/access-token` (`username` is the email address).
2. Send the Bearer access token to authenticated endpoints. `GET /api/v1/users/me` returns only public profile fields.
3. Browse `GET /api/v1/events/` and an event's available prices. `POST /api/v1/payments/buy-ticket` reserves the requested quantity and returns a Paystack checkout URL and reference.
4. Paystack's signed webhook or an authorized receipt verification confirms the charge through Paystack's API. Amount, currency, reference, local inventory, and local attendee snapshots are checked before tickets are issued atomically.
5. `GET /api/v1/users/my-tickets` lists the purchaser's individual admissions; `GET /api/v1/users/my-transactions` lists their purchase history. Each ticket has an owner-only detail and private PNG download endpoint.
6. Staff open a ticket's QR link and explicitly confirm admission. `POST /api/v1/admin/verify-ticket/{ticket_id}` requires an administrator and atomically records one check-in. Opening or refreshing the QR page does not check in a guest.

An authenticated purchase belongs to the signed-in buyer, even when attendees have different email addresses. Guest checkout returns a separate `verification_token` once. Store it securely and send it as `X-Verification-Token` for the receipt and `/payments/verify/{reference}/tickets/{ticket_id}/qr`. A public reference or matching email address never grants access to another account's purchase. The current website checkout requires sign-in so purchases appear in My tickets.

Revoked, used, expired, inactive-event, and unpaid tickets cannot be downloaded for admission or checked in. Reissuing is an explicit revoked-to-issued transition on the same ticket identity; it does not rotate the admission code. One successful check-in remains enforced.

`GET /api/v1/users/my-stats` returns the signed-in account's `total_spent`,
`events_attended`, `tickets_count`, and `upcoming_events`. Spending sums successful
orders once; attendance counts distinct checked-in events. Upcoming events count
distinct active future events with an unused, unrevoked paid ticket.

`PUT /api/v1/users/edit-profile` accepts multipart `firstname` and `lastname`,
optional `username`, and either `profile_image` or `remove_profile_image=true`.
Usernames normalize to lowercase, start with a letter or number, and contain
3–50 letters, numbers, dots, underscores, or hyphens. Duplicate usernames return
`409`. Images are decoded and validated as JPEG, PNG, or WebP, limited to 5 MiB,
and uploaded through Cloudinary. Profile updates cannot change administrator roles.

## Payment states

| Value | State | Meaning |
| --- | --- | --- |
| `1` | Ongoing | Awaiting provider confirmation; an unexpired reservation holds capacity |
| `2` | Failed | Payment was not completed or initialization failed |
| `3` | Successful | Verified payment and committed tickets |
| `4` | Refunded | Provider reported a reversal before fulfilment |
| `5` | Review required | Received payment cannot safely be fulfilled; review the administrator's `review_reason` |

A paid order with no remaining capacity is recorded for review, rather than overselling or claiming it was refunded. Refund execution and refund webhooks after fulfilment are not implemented. Operators must resolve review cases through the payment provider; an automatic refund is never implied.

## Email delivery

Mailgun sends welcome/login notices, reset links and confirmations, ticket emails, and revoke/reissue notices using the existing branded HTML templates. Configure the three Mailgun variables above; the key remains redacted and requests use only the official HTTPS US/EU API endpoints. Without configuration, account and payment actions remain available; explicit reset/resend requests return `503`.

Business changes and email intent commit atomically. Sending uses independent database sessions after the response, with PostgreSQL leases coordinating dispatch across processes. Request connections close before provider calls. Transient network/429/server failures retry with exponential backoff, up to six attempts. Invalid recipients/content and provider rejection stop for administrator review. A persistent process drains due work periodically; disable `MAILGUN_BACKGROUND_DISPATCH` on serverless hosts and schedule bounded drains instead. No Redis email queue or ARQ process is needed.

Read-only requests do not schedule email work. Both response-triggered delivery and
the periodic dispatcher use the asyncio executor, keeping slow provider requests
out of FastAPI's AnyIO worker pool for routes and database dependencies. Ticket
emails consistently display event dates and times in Lagos time (WAT).

Ticket QR attachments are generated locally and use the same private staff verification URL as account downloads. Delivery checks that tickets and reset links remain valid. Template data is escaped; click/open tracking is disabled. Reset context is removed after provider acceptance. Provider acceptance is tracked separately from actual inbox delivery, and delivery/bounce webhooks are not implemented. A process crash after Mailgun accepts but before recording its receipt can cause a duplicate email; stable message IDs aid correlation without claiming exactly-once delivery.

Mailgun sandbox domains send only to authorized recipients. Use a verified custom domain for production customer emails. See [DEPLOYMENT.md](../DEPLOYMENT.md) for host settings, migration and frontend connection steps.

## Request latency

Rate limiting uses SlowAPI's ASGI middleware. Synchronous database reads and QR
generation run in FastAPI's request workers; profile updates release their read
connection before password hashing or image uploads. Payment routes release the
database connection before waiting for Paystack. The safety middleware does not
read GET request bodies.

Responses include `Server-Timing: app;dur=...` in milliseconds, covering application
processing through response headers, including rate limiting. Compare this value
with the browser's network timing to distinguish backend processing from DNS,
connection, and download delays. It excludes post-response email delivery. Slow
Supabase queries, an exhausted connection pool, or a distant/unavailable Redis
host can still delay requests; the header helps investigate these rather than
assuming middleware is the sole cause.

## Administrator dashboard

Sign in with an active administrator account and open `/admin` on the frontend. Normal users cannot access administrator endpoints. The dashboard provides overview totals and recent activity, event creation/editing/pricing, ticket admission and revoke/reissue actions, transaction reports, account disable/restore, and outbox delivery/retry controls. Event disabling retains all history. Notification lists expose delivery metadata without private template context, reset tokens, or provider response bodies.

`GET /api/v1/admin/events/options` supplies the ticket filter with event IDs/titles,
including disabled events. It accepts `search` (up to 256 characters), nonnegative
`offset`, and `limit` (default 20, maximum 50), returning `events`, `offset`,
`limit`, and `has_more`. Admin authorization and rate limiting remain enforced.
Deploy this endpoint before or alongside the frontend's searchable event picker;
no database migration is required. See the [frontend performance audit](../client/docs/frontend-performance-audit.md)
for verification results, security decisions, and remaining deployment checks.

When `ADMIN_USER` is configured, startup grants administrator access to that
email's existing account as well as newly created bootstrap accounts. Existing
passwords, profile details, and disabled status are preserved. Restart the backend
after configuring this identity; the frontend refreshes permissions when opening
the dashboard and when returning to the browser tab.

## Verification

```sh
TEST_DATABASE_URL="postgresql://test_user:test_password@localhost/sunsowt_test?sslmode=disable" uv run pytest
uv run ruff check app tests migrations
uv run ruff format --check app tests migrations
```

Tests cover authentication, ownership, event/admin mutations, webhook verification, concurrent inventory allocation, duplicate fulfilment, admission state transitions, migrations, and SlowAPI quotas. Database tests require an explicit `TEST_DATABASE_URL` and use a new random PostgreSQL schema per test, including independent connections for concurrency checks. Only schemas created by the tests are dropped; tests never reuse the application connection string or reset the public schema. Without that test URL, database-dependent tests are explicitly skipped. Configuration and image-validation checks can run without a database. External payment/image services are mocked. No frontend tests are added.

See [CHANGELOG.md](CHANGELOG.md) for the fix inventory and the current verification status.
