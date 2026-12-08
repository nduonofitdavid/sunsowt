# Sunsowt frontend

The frontend for Sunsowt Entertainment, an entertainment company that creates and hosts its own events and plans and hosts events for individuals and brands, with music, nightlife, and culture at its heart. Built with React, TypeScript, Vite, and Tailwind CSS.

See the [frontend performance audit](docs/frontend-performance-audit.md) for the data-flow review, changes, request comparisons, full source index, and remaining uncertainties.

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

The shared theme, typography, buttons, and layout helpers live in `src/index.css`. Local fonts and photography are included in `src/assets`. The black navigation is shared across pages. The hero uses responsive versions of `homebg2.jpeg` on desktop and mobile. Story sections use compact image-first cards on phones and split panels on larger screens. Cards stack at every size when they fit below the header; short screens, enlarged text, and reduced-motion preferences use normal scrolling. The orange message strip scrolls left to right only when its content overflows, with a static reduced-motion layout. Section labels use plain type without decorative dots.

WebP versions in `src/assets/images/optimized/` keep the new photography small
enough for mobile while retaining the original uploads. Existing `assets` names
point to the optimized versions. Editorial sections mix older blue-lit and
monochrome DJ photographs with selected newer crowd photos. The original outdoor
crowd image is used on Our Story; the supplied home hero remains `homebg2.jpeg`.
Published photo albums continue to use the photos uploaded by administrators.

The Our Story page shares the responsive photo stack, adds subtle scroll reveals, and uses expandable event-format sections.

Motion powers shared entrance and scroll animations through
`src/components/reveal.component.tsx`. Public pages, account flows, and admin
pages use short, once-only reveals for headings, photos, panels, and card groups.
Card delays are capped at 200ms, and only opacity and vertical translation are
animated. `LazyMotion` loads the `domAnimation` feature set; components use the
smaller `motion/react-m` entry point. Reduced-motion preferences make reveals
immediately visible, including before the preference hook initializes. Keyboard
focus also reveals content immediately. Sticky stack ancestors, live QR codes,
camera previews, and route identities remain outside animation wrappers.
Account, authentication, and ticket screens load as separate route chunks so
their code is downloaded only when those screens are opened. The public event
discovery pages remain available in the initial bundle, and route components
keep their existing identities and form state.

Event cards use a compact landscape image and short summaries. Shared event collections scroll horizontally on mobile with a partial next card and native scroll snapping, then become a three- or four-column grid on larger screens.

Navigation is a floating black pill with responsive outer spacing and a short,
centered active-link underline. Shared `--nav-*` values align page clearance,
anchor scrolling, profile menus, and sticky cards with its height. The mobile
navigation drawer remains full screen.

Light and dark themes follow the operating system until a visitor uses the
sun/moon toggle. The preference is saved per browser; the monitor icon in
Appearance resets it to System. Theme controls are available from navigation, the
profile menu, and the admin header. Public and admin surfaces share semantic
Tailwind color tokens, including black feedback panels in dark mode.
The brand palette is orange (`#f57527`), black, white, and neutral gray. Orange
identifies primary actions, navigation states, and selected controls in both
themes. Small orange text uses an accessible darker shade in light mode and a
lighter shade in dark mode. Photography retains its original colors. Light mode
uses a pale gray canvas and white cards; dark mode uses charcoal surfaces and
light gray text. Sections share a continuous canvas and 40–72px
vertical spacing, without divider lines or decorative background fades. Neutral
panels group supporting content. The compact orange strip ends the photographic
hero, and a contained, rounded black footer anchors the page without a transition
spacer. Event discovery and planning content have separate, clear hierarchies,
informed by reviewing Eventbrite, Resident Advisor, and Shotgun. Status labels and icons
communicate success, warnings, and errors without depending on color. Input
boundaries have a separate control color, and cards retain subtle borders and
shadows. Theme-color metadata follows the palette before and after React starts.
Mobile event and ticket collections use compact 174–210px cards with sideways
scrolling. Text inputs retain a subtle focus border without a thick outer ring.

Admin route pages live in `src/pages/admin/` and use `.page.tsx` filenames.
Their reusable components live in `src/components/admin/` and use
`.component.tsx` filenames. The dashboard uses Tailwind utilities, with shared
control and responsive table utilities in `src/lib/admin-styles.ts`.

## Content and integration status

- Photo-library cards on the home and events pages load published, nonempty albums from `/events/library`, with server-side search, category filtering, and pagination. Categories come from `/events/library/categories`. Albums link to `/events/:id/photos`; no hardcoded event collections or photo-library fallback data are used. Static photography remains in the hero and brand story sections.
- Upcoming events load from the API, with separate loading, empty, and unavailable states. Published completed events load from `/events/past` with pagination; their real details remain accessible at `/events/:id` with sales closed. Existing `/events/live/:id` links continue to work. Removed static archive slugs return a proper 404.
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
- Event forms also support up to 12 optional gallery photos, with previews, removal, upload progress, and reuse of successful uploads after a failed save. The ordered `gallery_images` array is saved with the event. Public event pages show these photos below the ticket section in a responsive gallery with an accessible full-size viewer. Galleries may show past editions, venue photos, or the intended atmosphere. Apply backend migration `0006_event_gallery` before restarting the API.
- In **Admin → Events → Photos**, administrators can add or remove event photos independently of ticket prices, dates, and capacity. Saving uses `PATCH /admin/events/:id/gallery`; successful Cloudinary uploads are retained for retry if saving fails. Published events with photos automatically appear in the public photo library. Disabling an event keeps its photos private; clearing its gallery removes its album from the library. This uses the existing gallery column and requires no additional migration.
- `/admin/scan` supports rear-camera scanning, local QR image decoding, and manual ticket IDs or same-origin verification links. Scanning opens a preview; staff must explicitly confirm admission. Camera tracks stop after scanning, when the page hides, and on navigation. Camera access requires HTTPS or localhost. The pinned ZXing browser distribution loads from jsDelivr only when scanning starts; manual lookup remains available if it cannot load.
- The contact form opens a prefilled email draft addressed to `davidnduonofit47@gmail.com`. Visitors review the draft and press Send in their own email app. Set the optional public `VITE_CONTACT_EMAIL` at build time to change the recipient. Copy enquiry is available as a fallback; clipboard failure exposes selectable text. The form does not submit to an API or store personal details in browser storage.
- The Instagram link uses the `@sunsowt` handle from the existing content. Confirm it before public release.

Route titles cover public, authentication, account, and admin pages. Loaded event
and ticket details use their event name. Unknown routes and unavailable resources
show a themed 404; request failures offer a retry instead.

Group checkout offers **Keep all tickets** or **Send tickets to guests**. The first
recipient defaults to the buyer; other emails and guest names are optional.
Leaving an email blank keeps the pass with the purchase. Recipients can be added
later from **My tickets → Manage tickets**. Purchases appear as one compact card
with quantity, with individual passes inside `/account/orders/:id`.

Guests receive their own private QR email and can accept the pass at
`/tickets/claim`. The invitation token is captured from the URL fragment, removed
from the address bar, and held briefly in tab-scoped session storage across
sign-in/signup. It is cleared on success or expiry. The API verifies the signed
invitation and recipient email; the guest sees only accepted passes. A ticket
already accepted by a guest cannot be reassigned. Apply backend migration
`0007_ticket_recipients` before deploying this flow.

## Reusing loaded data

Event cards retain their full API event object and pass it to the detail/photo
route through a small in-memory handoff. The destination renders that object
without another detail request when it was fetched within 30 seconds. Public
event lists and photo categories use the same brief reuse window when navigating
back. Direct links, new tabs, expired data, and full browser reloads fetch normally.
Clicks keep the original fetch time rather than extending the data’s lifetime.

Order pages similarly pass individual ticket metadata to the ticket view, with a
15-second reuse window. Successful claims can do the same. Private data stays
in memory and is cleared when accounts change; ticket objects are not written to
browser history or persistent storage. QR images, payment verification, scanner
previews, and admission actions still use the backend. The server remains
responsible for price, capacity, ownership, and single-use admission checks.

`useApiResource` shares concurrent reads, including React StrictMode remounts.
Completed-response reuse is opt-in; other screens continue fetching on mount.
The memory store is bounded to 100 responses. Successful mutations invalidate
reusable data, and revision checks prevent an older card or in-flight read from
restoring pre-mutation data. Account changes discard private data while preserving
public event responses. Explicit reload bypasses a completed cached response.

Admin photo forms use the event already passed by their parent. Focused event
editors reuse a matching loaded row, and category creation refreshes only the
changed category list. The admin guard reuses a profile validated within 30
seconds; stale roles, manual permission refresh, and session checks still query
the server.

No frontend tests have been added.

See [DEPLOYMENT.md](../DEPLOYMENT.md) for connecting this frontend to your separately deployed backend.
