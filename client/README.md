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
`Invalid Version:` during optional-dependency resolution. The React hook/export
lint findings have been fixed; run `npm run lint` for the frontend check.

## Design

The shared theme, typography, buttons, and layout helpers live in `src/index.css`. Local fonts and photography are included in `src/assets`. The black navigation is shared across pages. Story sections use compact photo-and-copy rows on phones and tablets. On desktop, larger photo panels stack when they fit below the header; short screens and reduced-motion preferences use normal scrolling. The orange strip scrolls left to right only when its content overflows, with a static reduced-motion layout.

The Our Story page shares the responsive photo stack, adds subtle scroll reveals, and uses expandable event-format sections.

Event cards use a compact landscape image and short summaries. Shared event collections scroll horizontally on mobile with a partial next card and native scroll snapping, then become a three- or four-column grid on larger screens.

Light and dark themes follow the operating system until a visitor uses the
sun/moon toggle. The preference is saved per browser; the monitor icon in
Appearance resets it to System. Theme controls are available from navigation, the
profile menu, and the admin header. Public and admin surfaces share semantic
Tailwind color tokens, including black feedback panels in dark mode.
Mobile event and ticket collections use compact 174–210px cards with sideways
scrolling. Text inputs retain a subtle focus border without the outer orange ring.

Admin route pages live in `src/pages/admin/` and use `.page.tsx` filenames.
Their reusable components live in `src/components/admin/` and use
`.component.tsx` filenames. The dashboard uses Tailwind utilities, with shared
control and responsive table utilities in `src/lib/admin-styles.ts`.

## Content and integration status

- Previous events and event highlights are defined in `src/lib/events.ts`, with unique URLs and working category/search filters. Upcoming events load from the API, with separate loading, empty, and unavailable states.
- Archive details show that ticket sales are closed. No dates, prices, or live inventory are invented.
- Live event details at `/events/live/:id` support authenticated checkout using the server's ticket types and prices. The server reserves inventory and calculates the authoritative total. Payment redirects only accept HTTPS Paystack checkout addresses; `/payment/verify` confirms the server payment status before presenting tickets.
- `/auth/login` and `/auth/sign-up` connect to the server. `/account` provides paginated tickets and purchase history; `/account/tickets/:id` and `/tickets/:id` show an owned ticket. QR images are fetched with authorization and released from browser memory when the page closes. Used, revoked, and expired tickets do not request a usable QR code.
- A signed-in avatar is visible in the navigation on every public page. Its menu links to tickets, purchases, profile settings, and the dashboard for administrators. Account sections support direct links through `?section=tickets`, `?section=transactions`, and `?section=profile`.
- Profile settings update names, username, and a JPEG/PNG/WebP photo through the authenticated API. Photos support local preview, removal, and a 5 MiB limit; uploads use the existing server-side Cloudinary integration. Account statistics come from `/users/my-stats`: spending counts successful orders once, and attendance counts distinct events with confirmed check-ins.
- Checkout quantity uses accessible plus/minus controls, bounded to 1–20 tickets per order. Account, event, checkout, and ticket cards share solid surfaces, visible borders, and subtle shadows.
- QR links open `/tickets/verify/:id`, where authenticated staff can preview the event and guest before explicitly confirming admission. The server enforces staff access and single-use check-in; loading a QR URL never checks a guest in automatically.
- Access tokens are kept in memory and tab-scoped session storage so a payment redirect can return to the same session. They are never placed in URLs or local storage. Expired sessions return users to sign-in; sign-out revokes all account sessions on the server.
- `/auth/forgot-password` requests a Mailgun reset email; `/auth/password-reset` consumes the single-use link. Reset tokens are removed from the browser address bar and never stored in browser storage. Ticket details provide a rate-limited email resend action.
- `/admin` is a separate, lazy-loaded operations dashboard for administrator accounts, with a responsive sidebar, real metrics, event/pricing forms, ticket entry/revoke/reissue, purchase reports, customer disable/restore, and email delivery/retry controls. Permission checks run on the API as well as the frontend.
- Event forms accept a local JPEG/PNG/WebP cover up to 5 MiB, preview it, and upload it through the admin-only `/admin/events/upload-image` endpoint before saving its Cloudinary URL. Editing preserves the existing image unless a replacement is selected. Ticket selectors display the short ticket type name; descriptions remain separate.
- `/admin/scan` supports rear-camera scanning, local QR image decoding, and manual ticket IDs or same-origin verification links. Scanning opens a preview; staff must explicitly confirm admission. Camera tracks stop after scanning, when the page hides, and on navigation. Camera access requires HTTPS or localhost. The pinned ZXing browser distribution loads from jsDelivr only when scanning starts; manual lookup remains available if it cannot load.
- The contact form opens a prefilled email draft addressed to `davidnduonofit47@gmail.com`. Visitors review the draft and press Send in their own email app. Set the optional public `VITE_CONTACT_EMAIL` at build time to change the recipient. Copy enquiry is available as a fallback; clipboard failure exposes selectable text. The form does not submit to an API or store personal details in browser storage.
- The Instagram link uses the `@sunsowt` handle from the existing content. Confirm it before public release.

Route titles cover public, authentication, account, and admin pages. Loaded event
and ticket details use their event name. Unknown routes and unavailable resources
show a themed 404; request failures offer a retry instead.

No frontend tests have been added.

See [DEPLOYMENT.md](../DEPLOYMENT.md) for connecting this frontend to your separately deployed backend.
