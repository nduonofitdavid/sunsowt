# Sunsowt API

Supabase PostgreSQL, FastAPI, and SQLModel backend for event management, authenticated accounts, ticket purchases, and admission. Python uses two spaces per indentation level, enforced by Ruff.

## Local setup

Run commands from `server/` with Python 3.13 or newer:

```sh
uv sync --group dev
uv run --env-file app/.env alembic upgrade head
uv run --env-file app/.env uvicorn app.main:app --reload --port 8000
```

The frontend development server proxies `/api` to `http://127.0.0.1:8000`. In production, route `/api` to this service or configure the frontend's `VITE_API_BASE_URL` at build time. API documentation is available at `/docs`; `/health` checks database connectivity.

Settings are read from the process environment. `SUPABASE_DIRECT_CONNECTION_STRING` is required; there is no local-file database or `DATABASE_URL` fallback. The commands above explicitly load the local environment file into the launched process. If your deployment already injects environment variables, omit `--env-file app/.env`. The application itself never opens a dotenv file. Optional payment and image credentials are not required to start the API.

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `ENVIRONMENT` | `development`, `test`, or `production` | `development` |
| `SECRET_KEY` | Persistent JWT signing secret, at least 32 characters | Generated for development; required in production |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access-token lifetime | `60` |
| `SUPABASE_DIRECT_CONNECTION_STRING` | Direct Supabase PostgreSQL URL, kept secret on the server | Required |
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

Production requires HTTPS for the frontend, a persistent secret, and enabled SlowAPI with a shared `redis://` or `rediss://` storage URI. Redis is used only for rate counters; there is no ARQ worker or email queue infrastructure to run. Memory counters are suitable for a single development process. When using a reverse proxy, configure Uvicorn's trusted proxy addresses to obtain the actual client IP; arbitrary forwarded headers are not trusted by application code.

PostgreSQL URLs use the installed Psycopg2 driver. SSL defaults to `sslmode=require`; stronger explicit verification settings are preserved, and production rejects TLS downgrade modes. Keep the connection pool within your Supabase connection allowance across all API workers.

Do not expose database credentials or Paystack keys to the client bundle. A development-generated signing key changes across restarts; configure a persistent secret to retain sessions.

## Database upgrades

Run `uv run --env-file app/.env alembic upgrade head` against the intended Supabase project before starting the API. Migrations initialize the PostgreSQL schema, upgrade existing PostgreSQL application tables without dropping user or ticket records, add event ownership and audit records, and convert timestamps to `TIMESTAMP WITH TIME ZONE`. Existing naive timestamps are interpreted as UTC. Historical events with an unknown creator retain `created_by=NULL`; newly created events always record the authenticated administrator.

Application tables have row-level security enabled and client-role privileges revoked. The FastAPI server connects using the privileged direct connection and enforces its own user/administrator authorization. The Supabase anonymous and authenticated Data API roles cannot query password hashes, ticket credentials, or purchase secrets directly. This application does not switch to Supabase Auth or expose the direct connection string to the frontend.

Schema upgrades run explicitly through Alembic in every environment. API startup validates required tables and columns but never creates database files or alters a schema automatically. Back up an existing PostgreSQL database before applying migrations. Data-bearing downgrades remain disabled; restore a verified backup if rollback is needed.

The migration changes the database backend and schema; it does not transfer data out of any old local database file. No Supabase project or existing application data was modified during this update. A data transfer, if needed, should be planned separately.

The legacy `Ticket.alread_used` column remains for compatibility. Account responses expose `already_used`. Pending legacy purchases without local attendee snapshots or secure guest verification secrets require administrator review.

## Event disabling

`PATCH /api/v1/admin/events/{id}/disable` requires an administrator and sets `is_active=false`. Existing POST and DELETE `/api/v1/admin/events/delete/{id}` URLs are deprecated aliases for the same non-destructive action; all return HTTP `200`.

Disabling an event preserves its prices, tickets, purchases, creator, and audit records. It removes the event from public listings and blocks new bookings and admission while inactive. Account holders keep their historical ticket details; administrators retain access to the event. The status change and its `AdminAction.DISABLED` record commit together under a PostgreSQL row lock. Repeated or concurrent requests do not create duplicate disable records. Event creation, editing, and price changes also commit their audit entries in the same transaction.

## Account and ticket flow

1. Register with `POST /api/v1/auth/sign-up`, then sign in with the OAuth form endpoint `POST /api/v1/auth/login/access-token` (`username` is the email address).
2. Send the Bearer access token to authenticated endpoints. `GET /api/v1/users/me` returns only public profile fields.
3. Browse `GET /api/v1/events/` and an event's available prices. `POST /api/v1/payments/buy-ticket` reserves the requested quantity and returns a Paystack checkout URL and reference.
4. Paystack's signed webhook or an authorized receipt verification confirms the charge through Paystack's API. Amount, currency, reference, local inventory, and local attendee snapshots are checked before tickets are issued atomically.
5. `GET /api/v1/users/my-tickets` lists the purchaser's individual admissions; `GET /api/v1/users/my-transactions` lists their purchase history. Each ticket has an owner-only detail and private PNG download endpoint.
6. Staff open a ticket's QR link and explicitly confirm admission. `POST /api/v1/admin/verify-ticket/{ticket_id}` requires an administrator and atomically records one check-in. Opening or refreshing the QR page does not check in a guest.

An authenticated purchase belongs to the signed-in buyer, even when attendees have different email addresses. Guest checkout returns a separate `verification_token` once. Store it securely and send it as `X-Verification-Token` for the receipt and `/payments/verify/{reference}/tickets/{ticket_id}/qr`. A public reference or matching email address never grants access to another account's purchase. The current website checkout requires sign-in so purchases appear in My tickets.

Revoked, used, expired, inactive-event, and unpaid tickets cannot be downloaded for admission or checked in. Reissuing is an explicit revoked-to-issued transition on the same ticket identity; it does not rotate the admission code. One successful check-in remains enforced.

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

Mailgun integration is deferred. There are no SMTP credentials, outbound email calls, ARQ tasks, or background email workers. Core account and payment changes can save a pending notification intent in the same database transaction; nothing is dispatched yet. Password-reset requests and ticket resend requests return an honest `503` while delivery is unavailable. Single-use reset-token validation, expiry, and session invalidation are implemented for the future delivery adapter.

## Verification

```sh
TEST_DATABASE_URL="postgresql://test_user:test_password@localhost/sunsowt_test?sslmode=disable" uv run pytest
uv run ruff check app tests migrations
uv run ruff format --check app tests migrations
```

Tests cover authentication, ownership, event/admin mutations, webhook verification, concurrent inventory allocation, duplicate fulfilment, admission state transitions, migrations, and SlowAPI quotas. Database tests require an explicit `TEST_DATABASE_URL` and use a new random PostgreSQL schema per test, including independent connections for concurrency checks. Only schemas created by the tests are dropped; tests never reuse the application connection string or reset the public schema. Without that test URL, database-dependent tests are explicitly skipped. Configuration and image-validation checks can run without a database. External payment/image services are mocked. No frontend tests are added.

See [CHANGELOG.md](CHANGELOG.md) for the fix inventory and the current verification status.
