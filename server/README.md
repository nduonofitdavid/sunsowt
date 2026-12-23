# Sunsowt API

Fast API backend for event ticketing platform. Makes use of a supabase PostgreSQL database for persistent storage, Mailgun for handling mails, Paystack for secure payments, and Cloudinary for handling static file uploads.

## Features
- Secure payment through Paystack.
- Ticket check-ins through QR code.
- Bulk ticket purchase and distribution to multiple emails.
- Role based access control.

## Local setup
Run commands from `server/` with Python 3.13 or newer:

```sh
uv sync --group dev
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

API documentation is available at `/docs`; `/health` checks database connectivity.

## Configuration
The application needs the following environment variables to run with all features enabled. 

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

More information about interacting with the api can be found by conducting the docs available at `/docs`.