# Sunsowt frontend

The frontend for Sunsowt Entertainment, an entertainment company that creates and hosts its own events and plans and hosts events for individuals and brands, with music, nightlife, and culture at its heart. Built with React, TypeScript, Vite, and Tailwind CSS.

## Development

Use Node.js 24 LTS, matching `package.json` and `.nvmrc`.

```sh
npm ci
npm run dev
```

The development server proxies `/api` requests to `http://127.0.0.1:8000`.
Run the FastAPI server there. Production should route `/api/v1` to the backend;
for a separate API origin, set `VITE_API_BASE_URL` to its complete API prefix
(for example, `https://api.example.com/api/v1`) at build time and configure the
backend CORS origins accordingly. Never put API secrets in a `VITE_` variable.

## Production build

```sh
npm run build
npm run preview
```

The build runs TypeScript checks before bundling. 
