# Deploying Sunsowt

The frontend and API can use separate HTTPS domains. Deploy the API first, then put its public API URL into the frontend build settings. No live deployment or production migration is performed by adding these files.

## Backend environment

Set these in the backend hosting platform's secret/environment settings. Keep provider keys and database credentials on the backend.

| Variable | Production value |
| --- | --- |
| `ENVIRONMENT` | `production` |
| `HHIKER_ENV_FILE` | Empty string; deployment secrets come from the host |
| `SECRET_KEY` | A persistent, randomly generated secret with at least 32 characters; use the same value across replicas |
| `SUPABASE_CONNECTION_STRING` | Complete Supabase PostgreSQL URL, including password and `sslmode=require` |
| `FRONTEND_HOST` | The exact frontend HTTPS origin, for example `https://sunsowt.example` |
| `CORS_ORIGINS` | JSON array of allowed frontend origins, for example `["https://sunsowt.example"]`; leave unset to use `FRONTEND_HOST` |
| `RATE_LIMIT_STORAGE_URI` | Shared Redis URL, preferably `rediss://...`; required in production |
| `MAILGUN_API_KEY` | Mailgun sending API key |
| `MAILGUN_SANDBOX_DOMAIN` | Sandbox sending domain for staging; use the `MAILGUN_DOMAIN` alias with a verified custom domain in production |
| `MAILGUN_BASE_URL` | `https://api.mailgun.net` or `https://api.eu.mailgun.net`, matching the Mailgun domain's region |
| `EMAILS_FROM_EMAIL` | Optional verified sender; defaults to `postmaster@<sending-domain>` |
| `EMAILS_FROM_NAME` | Optional; defaults to `Sunsowt` |
| `PAYSTACK_SECRET_KEY` | The server-side Paystack secret for ticket checkout; use live credentials only for production |

The existing `SUPABASE_DIRECT_CONNECTION_STRING` name still works. `SUPABASE_CONNECTION_STRING` takes precedence when both are set. For an IPv4-only host, copy the **Session pooler** connection from Supabase Connect, on port **5432**. Preserve the full pooler username and URL-encode special characters in the password. Do not substitute the transaction pooler URL without reviewing connection behavior. [Supabase connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres).

Use Redis shared by all backend instances, and size PostgreSQL pools against the database connection limit. The defaults are five pooled connections plus five overflow connections per process; reduce `DATABASE_POOL_SIZE` and `DATABASE_MAX_OVERFLOW` for small databases or many replicas. For serverless instances, start with `DATABASE_POOL_SIZE=1` and `DATABASE_MAX_OVERFLOW=0` and monitor connection usage.

If profile uploads are needed, also configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. To bootstrap an administrator, provide `ADMIN_USER` as a JSON object containing `firstname`, `lastname`, `email`, `password`, and optional `username`; use a strong password of at least 12 characters. Remove that bootstrap setting after the administrator exists. The admin dashboard uses the normal sign-in page and checks the authenticated account's administrator role.

## Migrate before starting the API

Run the migration once as a release task against the intended database, using the same injected backend environment:

```sh
cd server
uv sync --frozen --no-dev
uv run alembic upgrade head
```

Keep migrations separate from the web process start command so replicas do not compete to change the schema. The API checks that migrations have been applied. Supabase tables remain behind the backend's authorization rules; do not put a PostgreSQL URL or Mailgun/Paystack key in a frontend variable.

The grouped-ticket release requires `0007_ticket_recipients` (following the event
gallery migration). Existing passes start at revision zero. Deploy the backend
and frontend together: the scanner must preserve revised QR parameters, and
ticket delivery uses the new order and claim pages on `FRONTEND_HOST`.

## Persistent backend host with Docker

Build from the repository root, with `server` as the Docker context:

```sh
docker build -t sunsowt-api ./server
```

The image uses Python 3.13, installs the locked production dependencies, includes the PostgreSQL client library, and runs as a non-root user. Environment files, local databases, private keys, and development environments are excluded from the build context. [uv Docker integration](https://docs.astral.sh/uv/guides/integration/docker/).

Configure the hosting platform to run this image, inject the environment above, expose `PORT` (default `8000`), and use `/health` for the health check. The image starts:

```sh
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

If the host supports a release command inside the built image, use `alembic upgrade head` there. The image already places the installed commands on `PATH`. For hosts that build Python directly, use `server` as the service root, Python 3.13, `uv sync --frozen --no-dev` as the build command, and `uv run uvicorn app.main:app --host 0.0.0.0 --port "$PORT"` as the start command.

For correct rate limiting behind a reverse proxy, configure Uvicorn to trust only that platform's documented proxy IPs using `FORWARDED_ALLOW_IPS`. Do not trust forwarded headers from arbitrary public clients.

## Mail delivery and retries

After a successful database commit, the API attempts a bounded delivery batch. With the default `MAILGUN_BACKGROUND_DISPATCH=true`, a persistent API process also drains due notifications every 30 seconds. PostgreSQL claims coordinate concurrent processes. Transient failures remain in the outbox and retry with backoff; administrators can inspect delivery state and retry failed items in the dashboard.

Mailgun's sandbox can send only to authorized recipients, with up to five authorized participants. For real customer emails, verify a custom sending domain and its required DNS records, then set `MAILGUN_DOMAIN` and the matching sender. [Mailgun sandbox limits](https://documentation.mailgun.com/docs/mailgun/user-manual/domains/domains-sandbox).

The dashboard's **Sent** state means Mailgun accepted the message for sending. It does not confirm delivery to an inbox; delivery/bounce webhooks are a separate integration.

## Optional serverless backend on Vercel

Create a separate Vercel project with **Root Directory `server`**, Python 3.13, and the backend environment above. The root `index.py` exports the existing FastAPI application using a supported discovery filename; a frontend SPA rewrite must not be added to this backend project. `.vercelignore` excludes local credentials, databases, development environments, and scratch files. Run database migrations as a separate release step. [Vercel FastAPI deployment](https://vercel.com/docs/frameworks/backend/fastapi).

Set `MAILGUN_BACKGROUND_DISPATCH=false` for serverless hosting: an in-process polling loop cannot provide a persistent retry worker when instances are suspended. Request-triggered sending can still run, and an administrator can use the dashboard's dispatch/retry controls. To drain the outbox independently, run the following command in a scheduled process with the backend environment and dependencies installed:

```sh
uv run python -c 'from app.core.db import engine; from app.services.notifications import deliver_pending; print(deliver_pending(engine, limit=100))'
```

Choose a schedule and execution timeout that let the bounded batch complete. Do not expose an unauthenticated drain endpoint or store administrator access tokens in a public URL.

## Frontend on Vercel

Use the frontend Vercel project with:

- **Root Directory:** `client`
- **Framework:** Vite
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment variable:** `VITE_API_BASE_URL=https://your-backend.example/api/v1`

`client/vercel.json` supplies the SPA fallback for direct page visits. Set `VITE_API_BASE_URL` before building and redeploy after changing it: Vite embeds this public URL into the built frontend. Put the resulting frontend origin in the backend's `FRONTEND_HOST` and `CORS_ORIGINS`, then restart/redeploy the backend. Add preview origins explicitly when needed; production and preview deployments have separate environment settings.

Register the public HTTPS payment webhook URL in Paystack as `https://your-backend.example/api/v1/payments/webhook`. Keep the Paystack secret aligned with the intended test/live environment.

## Check the connected deployment

1. Open the backend `/health` URL and confirm `{"status":"ok"}`.
2. Open the frontend events page and confirm it loads the backend's published events.
3. Sign in as a customer and check the account/ticket pages; sign in as an administrator and check the dashboard.
4. Use an authorized Mailgun sandbox recipient to request a password email, then check its state in the dashboard and receipt in the test inbox.
5. Complete a Paystack test payment, verify the resulting ticket appears, and confirm the webhook updates the order without issuing duplicate tickets.

Production credentials, migrations, email delivery, and payment flows must be checked in the target environment before opening bookings to customers.
