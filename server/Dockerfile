# syntax=docker/dockerfile:1

FROM python:3.13-slim-bookworm AS builder

# Pin dependency tooling for reproducible image builds.
COPY --from=ghcr.io/astral-sh/uv:0.9.7 /uv /usr/local/bin/uv

ENV UV_PYTHON_DOWNLOADS=never \
    UV_LINK_MODE=copy \
    UV_COMPILE_BYTECODE=1

RUN apt-get update \
    && apt-get install --no-install-recommends -y build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen --no-dev --no-install-project


FROM python:3.13-slim-bookworm AS runtime

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PATH="/app/.venv/bin:$PATH" \
    HHIKER_ENV_FILE="" \
    PORT=8000

RUN apt-get update \
    && apt-get install --no-install-recommends -y ca-certificates libpq5 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system sunsowt \
    && useradd --system --gid sunsowt --create-home sunsowt

WORKDIR /app
COPY --from=builder /app/.venv /app/.venv
COPY --chown=sunsowt:sunsowt app ./app
COPY --chown=sunsowt:sunsowt migrations ./migrations
COPY --chown=sunsowt:sunsowt alembic.ini ./

USER sunsowt
EXPOSE 8000

# Keep one server process per container; the hosting platform handles replicas.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port \"${PORT:-8000}\""]
