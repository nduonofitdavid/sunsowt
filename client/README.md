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

The build runs TypeScript checks before bundling. Configure your host to serve `index.html` for application routes such as `/events/after-dark`.

## Vercel deployment

Set the Vercel project's **Root Directory** to `client`. The checked-in
`vercel.json` configures Vite, `npm ci`, `npm run build`, and the `dist` output
directory. `package.json` selects Node.js 24. Page requests fall back to
`index.html`; `/api` requests remain separate from client routing.

Set `VITE_API_BASE_URL` to the deployed backend's complete API prefix (for
example, `https://api.example.com/api/v1`) before building. Vite's local
development proxy does not run on Vercel. Allow the deployed frontend origin in
the backend CORS configuration.

Commit both dependency manifests together. The lockfile includes complete
metadata for optional native packages across platforms. If a deployment cached
the older incomplete lockfile, redeploy once with the existing build cache
disabled. Do not delete the lockfile during deployment or install with
`--omit=optional`; Vite and Tailwind use native optional packages.

An npm `Unknown env config "cache-dir"` warning is separate from a dependency
version error. This repository does not set that option. If it was added in
Vercel's environment settings, remove `NPM_CONFIG_CACHE_DIR` (or
`npm_config_cache_dir`); npm's supported cache-directory variable is
`NPM_CONFIG_CACHE`.

The installation repair was verified with fresh `npm install` and `npm ci`
installations and a successful production build. The original lockfile reproduced
`Invalid Version:` during optional-dependency resolution. ESLint separately
reports six existing React hook/export findings; lint is not part of the current
production build command.

## Design

The shared theme, typography, buttons, and layout helpers live in `src/index.css`. Local fonts and photography are included in `src/assets`. The black navigation is shared across pages. Story sections use compact photo-and-copy rows on phones and tablets. On desktop, larger photo panels stack when they fit below the header; short screens and reduced-motion preferences use normal scrolling. The orange strip scrolls left to right only when its content overflows, with a static reduced-motion layout.

The Our Story page shares the responsive photo stack, adds subtle scroll reveals, and uses expandable event-format sections.

Event cards use a compact landscape image and short summaries. Shared event collections scroll horizontally on mobile with a partial next card and native scroll snapping, then become a three- or four-column grid on larger screens.

## Content and integration status

- Previous events and event highlights are defined in `src/lib/events.ts`, with unique URLs and working category/search filters. Upcoming events load from the API, with separate loading, empty, and unavailable states.
- Archive details show that ticket sales are closed. No dates, prices, or live inventory are invented.
- Live event details at `/events/live/:id` support authenticated checkout using the server's ticket types and prices. The server reserves inventory and calculates the authoritative total. Payment redirects only accept HTTPS Paystack checkout addresses; `/payment/verify` confirms the server payment status before presenting tickets.
- `/auth/login` and `/auth/sign-up` connect to the server. `/account` provides paginated tickets and purchase history; `/account/tickets/:id` and `/tickets/:id` show an owned ticket. QR images are fetched with authorization and released from browser memory when the page closes. Used, revoked, and expired tickets do not request a usable QR code.
- QR links open `/tickets/verify/:id`, where authenticated staff can preview the event and guest before explicitly confirming admission. The server enforces staff access and single-use check-in; loading a QR URL never checks a guest in automatically.
- Access tokens are kept in memory and tab-scoped session storage so a payment redirect can return to the same session. They are never placed in URLs or local storage. Expired sessions return users to sign-in; sign-out revokes all account sessions on the server. Email recovery and ticket emailing remain unavailable until the email service is configured.
- The contact form prepares and copies an enquiry. It does not send messages or store personal details in local storage. Clipboard failure exposes selectable prepared text.
- Enquiry delivery remains deferred. Contact enquiries are not submitted to an API.
- The Instagram link uses the `@sunsowt` handle from the existing content. Confirm it before public release.

No frontend tests have been added.
