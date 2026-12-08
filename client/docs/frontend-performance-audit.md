# Frontend data flow and performance audit

Date: 8 December 2026. Starting commit: `2c54b29`. Includes the initial audit and the subsequent uncertainty-resolution pass.

The working tree was clean when this audit started. This document separates changes made during this audit from behavior that was already correct. Request counts below come from source paths, not a browser benchmark.

## Scope and inspection trail

The initial audit reviewed all 116 TypeScript, TSX, and CSS files under `src/`. The follow-up adds four small modules/components, bringing the indexed total to 120. Reviewed the frontend manifests, lockfile metadata, build/deployment configuration, HTML entry, README, and local instructions. The file index below records every source file and its inspection area.

Images, font files, SVGs, and public files were inventoried for size and references, rather than treating binary assets as application code. Generated bundles were inspected after building. Dependency implementation files and generated build caches were excluded. Dotenv files, credentials, and private keys were neither read nor copied into the build workspace.

The inspection followed four paths:

1. Trace every `api`, `apiBlob`, `fetch`, and `useApiResource` call to its consumer. Check whether the requested fields are used and whether a parent already owns the complete response.
2. Follow navigation from event lists to details/photos, and from account lists to orders/tickets. Check cache timestamps, session boundaries, and mutation invalidation before reusing data.
3. Review admin filters, modal inputs, retry behavior, and route imports. Distinguish reusable options from operational data that needs a fresh read.
4. Review timers, image loading, shared formatters, asset references, configuration, and emitted route chunks. Avoid introducing another state library or caching framework.

The initial read-only backend checks covered public event routing, account/order response shapes, authentication responses, and ticket recipient/presentation contracts. The follow-up also inspected request middleware, CORS, database pooling, rate limiting, checkout, payment verification, QR generation, and admission. It adds one authenticated admin event-options endpoint and response schemas, with targeted backend coverage; no database migration or production data change is required.

## Changes and reasons

| Area | Files changed or created | Change and reasoning |
| --- | --- | --- |
| Upcoming events | `src/components/upcomingevents.component.tsx` | Replaced the default maximum of 100 full event records with 12 visible records plus one lookahead record. Previous/Next controls keep all events reachable without rendering the whole catalogue at once. |
| Shared pagination | **Created** `src/components/eventpagination.component.tsx`; updated `pastevents.component.tsx` and `photolibrary.component.tsx` | Reused one small pagination component across the three public collections. It handles disabled controls and hides itself when there is only one page. |
| Deferred photo data | **Created** `src/hooks/useNearViewport.ts`; updated `src/components/photolibrary.component.tsx` | Start album/category reads once the section is within 400px of the viewport. Uses the installed Motion observer with `once: true`; no additional dependency. The section and hash target remain mounted, and waiting content is shown as loading. |
| Event rendering | `src/pages/liveevent.page.tsx`, `src/components/eventbooking.component.tsx` | Moved the 30-second clock into the booking sidebar. Time changes no longer rerender the entire event description/gallery. Checkout also checks the exact current end time when submitted; the API still authorizes every purchase. |
| Thumbnail decoding | `src/components/eventcard.component.tsx`, `src/components/upcomingevents.component.tsx` | Added asynchronous decoding to lazy event thumbnails. This is a browser hint, not a guarantee of a measured rendering improvement. |
| Account sections | `src/pages/account.page.tsx` | Profile/settings no longer mounts unused activity statistics or requests `/users/my-stats`. |
| Short account reuse | `src/components/accountstats.component.tsx`, `src/components/accountactivity.component.tsx` | Opted into the existing 30-second cache for statistics and each paginated orders/transactions response. Returning to a recently visited tab/page can render its existing snapshot. |
| Order navigation | `src/pages/order.page.tsx` | Opted complete order metadata into the existing 15-second cache, matching the individual-ticket reuse window. Summary cards still fetch the full order because their response does not contain its individual passes. |
| Profile submissions | `src/components/profileform.component.tsx` | Compare trimmed fields with the saved profile, matching outgoing request normalization. Whitespace-only edits no longer trigger a PUT and invalidate unrelated cached resources. |
| Payment freshness | `src/pages/payment.page.tsx` | Successful verification is a GET that can issue tickets or change purchase status. Terminal outcomes now clear reusable snapshots once per transaction/status, so returning to the account does not reuse pre-verification totals/orders. Ongoing results do not invalidate, and the effect does not reload verification. |
| Admin category inputs | `src/pages/admin/events.page.tsx`, `src/components/admin/eventcategories.component.tsx`, `src/components/admin/eventform.component.tsx` | Fetch ticket types only when an event form or category modal needs them. Event categories remain eager because the visible filter uses them. Both option lists reuse responses for 60 seconds. Loading/error UI blocks incomplete forms; retry reloads only failed sources. Keep the category modal mounted during refresh so its feedback survives. |
| Admin ticket filters | `src/pages/admin/tickets.page.tsx`; **created** `src/components/admin/eventpicker.component.tsx` | The follow-up replaces the full-record selector with an on-demand searchable/paginated picker. Fetch only IDs/titles, including events beyond the former 100-record cap. Reuse option pages for 60 seconds; operational tickets remain fresh. |
| Admin code loading | `src/pages/admin/dashboard.page.tsx` | Seven child pages now use `React.lazy` and a local Suspense boundary. Opening the overview no longer eagerly loads all event forms, customer tools, and scanner page code. The dashboard navigation remains mounted. |
| Public request headers | `src/lib/api.ts`; **created** `src/lib/public-events.ts` | Do not automatically attach the session token to recognized public catalogue GET/HEAD routes. The shared allowlist also governs what can survive a session-cache reset. Unknown event paths and mutations retain normal authentication/private cache handling. |
| Shared formatting | `src/lib/api.ts` | Reuse the currency/date formatter instances instead of constructing an `Intl` formatter for every card/table value. Formatting options and displayed values remain the same. |
| Review trail | **Created** this document; linked it from `README.md` | Record the inspection, implementation, retained decisions, verification, and remaining uncertainty in the repository. |

## Request and payload differences

These comparisons assume no successful intervening mutation or account change, no explicit Reload, matching query parameters, and navigation inside the stated reuse window. Authentication reads are excluded from page-specific counts.

| Flow | Before this audit | After this audit |
| --- | --- | --- |
| Open account directly on Profile | Profile from auth state + one unused statistics GET | Profile from auth state; no statistics GET |
| Tickets → transactions → tickets within 30s | Three activity-list GETs | Two activity-list GETs |
| Account → order → account within 30s | Repeat statistics + account list GETs on return | Reuse both responses on return |
| Order → individual ticket → order within 15s | Repeat full order GET on return | Reuse full order metadata; QR retrieval remains fresh |
| Cold admin Events browsing | Three GETs: events, event types, ticket types | Two GETs: events and event types; ticket types wait for form/category intent |
| Return to admin Events within 60s | Three GETs | One fresh events GET; cached event types; ticket types remain deferred |
| Open/return to admin Tickets without opening its event filter | Fresh tickets + full event options GETs | Only the fresh tickets GET; no options request until the picker opens |
| Events catalogue before photo library approaches viewport | Four section reads | Two immediate section reads; two photo/category reads deferred |
| Home before photo library approaches viewport | Two section reads | One immediate past-events read; one photo read deferred |
| First upcoming-events page | Up to 100 full event records | Up to 13 records, with 12 visible; an 87% lower maximum record count |

Deferred reads still occur if the visitor scrolls to that section. On short/empty pages, the library may already be within the preload margin and load promptly. Pagination reduces initial payload/rendering work; browsing every page can produce more requests than the former single large response. The record-count comparison is not a claim about exact byte savings or server latency.

## Data passing already working, retained deliberately

- **Event list → detail/photo route:** cards already retain the complete server event object. A click seeds the matching detail cache using the original fetch timestamp, account scope, and mutation revision. Details reuse it within 30 seconds. Direct links, new tabs, expired snapshots, and reloads still fetch. Passing only the displayed title/image would be an incomplete substitute.
- **Order → individual ticket:** full ticket metadata already passes through rows into the existing 15-second handoff. Claim/recipient updates use the complete returned ticket. No extra detail request was introduced.
- **Profile/navigation:** the auth provider already owns the current user. Header, avatar, profile menu, and settings consume that state rather than each loading `/users/me`. Profile saves use the returned profile directly.
- **Authentication:** login returns a token, not an account profile, so the following `/users/me` request is required. Concurrent refreshes are shared; the existing 30-second permission/focus checks are retained.
- **Admin data:** event/photo editors receive complete event records and option lists from their parent. Transaction/customer actions receive parent records. The overview already uses one aggregate response for its chart, metrics, summaries, and activity.
- **Gallery/lightbox:** image metadata is passed through props; opening a viewer does not refetch event metadata. Object URLs, camera tracks, observers, and listeners already have cleanup.
- **Search:** public photo and admin search use explicit submission. Typing alone does not request another page. Changing filters resets pagination.
- **Static pages:** Our Story, planning, contact, and 404 pages have no API data requests. The enquiry form intentionally uses email drafts/clipboard rather than an API submission.

Upcoming, past, and album collections remain separate reads: their date conditions, ordering, and membership differ. Album categories remain a server read because a single filtered page cannot supply the full valid category list. Combining these from whichever page happened to load first would silently omit records.

## Cache and security decisions

Kept the existing small cache rather than introducing another provider, query library, persistence layer, or endpoint registry. Concurrent identical reads are shared; completed-response reuse is explicit. The store remains bounded to 100 responses.

| Resource | Reuse allowed when mounting/navigating |
| --- | --- |
| Public event collections/details/categories | Existing 30 seconds |
| Account statistics/orders/transactions | 30 seconds |
| Complete order/ticket metadata | 15 seconds |
| Admin event/ticket categories and ticket-filter event options | 60 seconds |
| Admin operational lists/overview/ticket previews | Fresh reads |
| Payment verification, QR images, admission lookup/actions | Fresh reads/actions |

These are cache lookup ages, not polling intervals or a guarantee that a mounted view updates itself after that duration. Other-device changes can be absent from a reused snapshot; mounted pages retain their existing refresh behavior. Existing retries/manual reloads bypass completed snapshots.

Successful local non-GET mutations invalidate cached resources. Account changes discard private snapshots, and scope/revision guards reject outdated handoffs and errors. Only explicitly recognized public event routes survive an account change: the catalogue root, past events, library, library categories, and UUID event details. A future authenticated route beneath `/events/` will not automatically inherit public handling. Server-side ownership, prices, inventory, role checks, recipient claims, and single-use admission remain authoritative.

Payment verification invalidation stays local to its page. The generic API wrapper is not taught payment business rules. The resource hook currently does not subscribe mounted pages to every global invalidation; adding that later must avoid causing payment verification to refetch itself.

## Asset/build inspection

- Inventoried 53 image files, 42 font files, 19 asset SVG icons, and three public SVG files. The source image/font collection is approximately 159 MB; this is repository size, not startup traffic.
- The active hero already selects an optimized WebP: 48,698 bytes on mobile or 115,718 bytes on desktop. Supporting displayed legacy images are approximately 46–96 KB. Kept that mix and the complete asset export catalogue requested earlier.
- CSS references only Garet Book WOFF2 (50,408 bytes) and Space Grotesk variable TTF (134,112 bytes), both with `font-display: swap`. Unused font originals do not become startup requests.
- Initially, importing the complete asset catalogue caused unused image URLs/files to be emitted. The follow-up imports displayed assets directly in seven consumers and moves partnership content to `src/lib/partnerships.ts`. The complete `assets` object and its partnership re-export remain available for compatibility; all original photos are retained. The unused catalogue is now outside the production dependency graph. See the controlled comparison below.
- All 19 direct dependency versions and Node 24 metadata match the lockfile. No dependency installation or manifest/lockfile change was needed.
- Existing public discovery routes remain eager. Account/auth flows were already split; this audit additionally splits the seven admin pages. The public entry bundle remains a useful future optimization target, but loading every public route on demand would introduce navigation download waits and needs measurement.

## Uncertainty resolution pass

Security is the first constraint in this pass. No authentication, ownership check, permission refresh, TLS requirement, transaction lock, connection-health check, or rate-limit safeguard was removed to improve a benchmark. Cache reuse windows were not extended.

| Original uncertainty | Current status | Resolution or evidence still needed |
| --- | --- | --- |
| 1. Full admin event picker and 100-event cap | Implemented; PostgreSQL integration verification pending | Added `/admin/events/options` and a small searchable picker. Fetches only IDs/titles, not full event records. Authentication remains inherited from the admin router. See endpoint and rollout details below. |
| 2. Backend/middleware latency | Local behavior verified; production measurements pending | Existing `Server-Timing` already measures application work through response headers. GETs do not buffer bodies. Retained security-related work and documented a measurement procedure instead of assuming middleware is the bottleneck. |
| 3. Cross-origin/preflight behavior | Isolated middleware behavior verified; deployed origins pending | Allowed-origin and rejected-origin probes passed against production CORS options with fixture origins. Public handling now uses an explicit shared allowlist. Deployment-specific request timing still needs a browser capture. |
| 4. Broad mutation invalidation | Resolved decision: retain conservative behavior | Resending a ticket changes the notification outbox and admin overview delivery counts, even if ticket ownership is unchanged. Skipping all invalidation would miss these effects. Retained the small conservative mechanism instead of adding a fragile route-dependency map or caller-controlled bypass. |
| 5. Deferred loading, filters, and pagination UX | Failure handling improved; rendered smoke checks pending | Photo-category failures now show a separate retry that refetches only categories. Sections/hash targets remain mounted and filters reset page offsets. The concrete browser checks below are still required; source/build checks do not prove visual behavior. |
| 6. Assets and variable font | Unused asset emission resolved; font conversion deferred | Controlled builds remove 30 emitted image/SVG files without changing displayed images. Keep the variable TTF until lossless WOFF2 tooling and axis/glyph/visual verification are available. No suitable converter is installed locally. |
| 7. Cached metadata vs authorization | Server paths inspected; client boundaries strengthened | Verified authoritative checkout/payment/QR/admission checks in source. Added explicit refresh controls for account statistics, activity, orders and tickets. Ticket refresh/retry also reloads its QR. Local recipient patches now yield to newer order snapshots. |

### New changes and contracts

- **Admin event options:** `server/app/api/routes/admin.py` selects only `Event.id` and `Event.title`, including disabled events needed for historical ticket filtering. `EventOptionsPage` in `server/app/model.py` returns `{ events, offset, limit, has_more }`. Default limit is 20, maximum 50, offset is nonnegative, and search is capped at 256 characters with SQL wildcard escaping. Stable date/UUID ordering and one lookahead row avoid a separate count query. The route precedes `/events/{id}` and retains the router's admin dependency and SlowAPI protection.
- **Picker data flow:** `src/components/admin/eventpicker.component.tsx` owns the bounded search/page read only while its modal is open. It passes the chosen ID/title directly to the tickets page; the operational query uses the ID. Search submits explicitly rather than issuing requests per keystroke. Loading/error/retry, clearing to All events, and Previous/Next are supported.
- **Explicit freshness:** the ten-line `src/components/resourcerefresh.component.tsx` is reused by statistics, activity, order, and ticket views. A deliberate refresh bypasses its completed cached snapshot without background polling. Ticket refresh removes the old object URL while loading fresh authorized metadata and, if still issued, a fresh QR. Retrying a rejected QR also checks ticket status again instead of repeatedly requesting a revoked/used pass.
- **Order updates:** local recipient-save responses overlay only older fetched order snapshots by revision/timestamp. After a newer server read, an earlier local patch cannot mask updated recipient or admission metadata. The existing local form drafts are not used as authority for ticket ownership.
- **Public-route classification:** `src/lib/public-events.ts` centralizes the small allowlist for anonymous read headers and cache preservation. Unknown paths and every mutation are treated conservatively. `useApiResource` also ignores late errors from an older account scope, matching its existing successful-response guard.
- **Photo categories:** a failed categories read is surfaced independently of a successful album read. Retry does not throw away already loaded albums or refetch them unnecessarily.

### Controlled asset comparison

Built identical isolated source snapshots, then overlaid only the asset-scope changes. Both builds excluded dotenv and used the same installed toolchain. The comparison includes the complete catalogue on disk in both cases.

| Build artifact | Before asset changes | After asset changes |
| --- | --- | --- |
| Emitted image/SVG files | 41 | 11 |
| Emitted image/SVG bytes | 5,582,649 | 755,572 |
| Entry JavaScript, Vite | 470.54 kB | 468.68 kB |
| Entry JavaScript gzip, Vite | 150.79 kB | 149.85 kB |

This removes **4,827,077 bytes (86.5%) of emitted image assets** and a small amount of JavaScript. It is deployment-output savings, not proof that those unused images previously downloaded on page load. The active hero/photo URLs, responsive sources, image contents, and complete asset catalogue are preserved. The extra refresh/picker changes are outside this controlled comparison.

For a later font change, use a lossless WOFF2 converter that preserves variable-font tables. Compare `fvar` axes/ranges, glyph mapping (`cmap`), names, and rendered weights before updating CSS. The available regular WOFF does not replace the variable TTF. Keep `font-display: swap` and the original font for rollback; this remains optional work requiring tooling and visual verification.

### Middleware, CORS, and authorization evidence

Ran isolated probes using the actual `RequestSafetyMiddleware` class and CORS constructor options extracted from `server/app/main.py`, with synthetic endpoint/origin values. These checks do not import application settings, read dotenv, contact PostgreSQL, or measure production infrastructure.

| Probe | Observed result |
| --- | --- |
| Allowed-origin public GET | 200, exact allow-origin, `Vary: Origin`, exposed `Server-Timing` |
| Allowed Authorization preflight | 200; existing 600-second preflight cache |
| Untrusted-origin preflight | 400; no allow-origin response |
| Private 401 fixture through safety middleware | `Cache-Control: no-store` and `nosniff` retained |
| JSON body larger than 1 MiB | 413 with private no-store headers |
| GET body reads in safety middleware | Zero calls to `receive()` |
| Synthetic 10ms handler | Approximately 10.3ms reported application duration |

These are middleware contract checks, not end-to-end authorization tests. Separately inspected the real server paths: checkout rereads price/capacity with inventory locks; payment verification checks ownership or its guest verification token; QR generation checks current ownership/usability; admission checks current permissions and uses a conditional database update to reject reuse/revocation. Descriptive client snapshots never authorize these actions.

The installed SlowAPI ASGI middleware invokes synchronous rate-storage operations. A slow remote Redis can therefore delay the event loop. Production already requires shared Redis and bounds connection/socket waits to three seconds, failing closed with 503 when protection is unavailable. Retain those guarantees. Measure Redis latency and place it in the same region as the API before considering a supported middleware/storage change. Do not switch production to in-memory limits, remove protection, or fail open for speed.

Also retain PostgreSQL TLS, `pool_pre_ping`, the existing bounded pool, permission checks and transaction locks. Existing timing excludes DNS/TLS, upstream proxy/network travel, response-body transfer, and post-response email delivery; it cannot identify a specific slow SQL query by itself.

### Remaining evidence and concrete verification procedure

1. **Deploy API contract first.** Deploy the backend endpoint before or alongside the updated frontend. It uses existing columns and needs no migration. If an older backend is still running, the picker shows a retryable error while ordinary ticket browsing continues to work.
2. **Run PostgreSQL coverage only against a disposable database.** Supply an explicit `TEST_DATABASE_URL`, then run `.venv/bin/pytest tests/test_events_admin.py -q` from `server/`. Fixtures create isolated random schemas and never reuse the application connection string. Required cases cover admin denial, results beyond 100, disabled events, lookahead, wildcard escaping, and invalid limits/search length. These integration cases were skipped here, not reported as passed.
3. **Measure the deployed public read.** Substitute actual public origins below and repeat a small sample from the deployed frontend's region. Compare DNS/TLS completion, TTFB/total, status, and `Server-Timing`. Record p50/p95 with warm and cold connections before changing pooling or middleware. High application time calls for database/pool/Redis measurements; low application time with high TTFB points toward network/proxy/hosting work. Do not infer precise SQL duration from the aggregate header.

   ```sh
   audit_api_origin="https://api.example.com"
   curl --silent --show-error --max-time 20 --output /dev/null --dump-header - \
     --header "Origin: https://frontend.example.com" \
     --write-out '\nDNS complete=%{time_namelookup}s TLS complete=%{time_appconnect}s TTFB=%{time_starttransfer}s total=%{time_total}s status=%{http_code}\n' \
     "$audit_api_origin/api/v1/events/?limit=13&offset=0"
   ```

4. **Inspect real browser network behavior.** While signed in, public event GETs should omit Authorization; account/admin calls retain it. Confirm allowed deployment origins, rejected untrusted-origin preflights, visible timing and retry headers, and private no-store responses. CORS is browser access policy, not authentication. Record timings/status only; do not copy credentials, QR contents, or private bodies into this trail.
5. **Complete the rendered smoke pass.** On mobile portrait/landscape and desktop, open `/events#photo-library` directly, scroll to deferred content, use search/category then Next/Previous, and retry a failed category request without losing albums. Check empty first/later pages, slow networks, keyboard modal focus, clearing event filters, and selecting a result beyond 100. Refresh account activity after a change from another device; refresh an order after a recipient change; refresh/retry a used/revoked ticket and confirm no usable QR is displayed. No rendered browser pass is claimed here.

Production origins, live latency, real PostgreSQL integration results, and rendered-device behavior remain evidence-dependent. This audit supplies implementation, local contract evidence, and completion criteria rather than marking those unknowns resolved without observation.

## Validation

- Full frontend ESLint: passed.
- TypeScript and Vite production build: passed in an isolated `/tmp` copy containing source/config/public files and the installed dependencies, without dotenv files.
- Initial clean production build: entry JavaScript 470.53 kB (150.79 kB gzip); CSS 85.00 kB (16.09 kB gzip), as reported by Vite. Final follow-up build, including new controls: entry JavaScript **469.25 kB (150.04 kB gzip)**; CSS **85.11 kB (16.11 kB gzip)**. All seven admin pages remain separate route chunks. The asset-only comparison above has a controlled baseline; these complete-build sizes are not a network-speed benchmark.
- `git diff --check`: passed.
- Independent review of the public/account changes found no concrete regressions in session isolation, payment invalidation, lookahead offsets, filter resets, deferred reads, or QR separation.
- Follow-up backend checks: Ruff passed for changed Python files. `pytest tests/test_request_handling.py tests/test_events_admin.py -q`: **8 passed, 33 skipped**; skipped cases require an explicit disposable PostgreSQL URL. Two nonfatal warnings concern the installed AnyIO pytest adapter's deprecated alias and SlowAPI's intentionally disabled dotenv path. No test failure was hidden.
- A one-off inline endpoint contract/PostgreSQL-compiler check passed: two selected columns, 20+1 lookahead, offset 100, escaped search, response shape, route precedence and inherited admin dependency. Isolated HTTP attempts for this new endpoint stalled during synchronous dependency execution in this sandbox; they were stopped and are not counted as a successful endpoint runtime check. The committed PostgreSQL regressions remain the reproducible integration verification.
- Added targeted backend coverage for the new endpoint. No frontend tests were added or run, and no dependencies were installed. The final source index includes the follow-up files.

## File-by-file source index

The following index is exhaustive for `src/` application text files at completion. A file listed as unchanged was still inspected for request ownership, response completeness, rendering work, or cleanup as appropriate to its role. Asset payloads are covered by the inventory above.

<!-- source-index -->

### Shared hooks, contexts, contracts, entry, and styling

| File | Audit status |
| --- | --- |
| [src/App.tsx](../src/App.tsx) | Inspected; retained |
| [src/assets/assets.ts](../src/assets/assets.ts) | Changed |
| [src/assets/images.d.ts](../src/assets/images.d.ts) | Inspected; retained |
| [src/contexts/auth-state.ts](../src/contexts/auth-state.ts) | Inspected; retained |
| [src/contexts/auth.context.tsx](../src/contexts/auth.context.tsx) | Inspected; retained |
| [src/contexts/theme-state.ts](../src/contexts/theme-state.ts) | Inspected; retained |
| [src/contexts/theme.context.tsx](../src/contexts/theme.context.tsx) | Inspected; retained |
| [src/hooks/useApiResource.ts](../src/hooks/useApiResource.ts) | Changed |
| [src/hooks/useAuth.ts](../src/hooks/useAuth.ts) | Inspected; retained |
| [src/hooks/useNearViewport.ts](../src/hooks/useNearViewport.ts) | Created |
| [src/hooks/useNow.ts](../src/hooks/useNow.ts) | Inspected; retained |
| [src/hooks/usePageTitle.ts](../src/hooks/usePageTitle.ts) | Inspected; retained |
| [src/hooks/useTheme.ts](../src/hooks/useTheme.ts) | Inspected; retained |
| [src/hooks/useTicketScanner.ts](../src/hooks/useTicketScanner.ts) | Inspected; retained |
| [src/index.css](../src/index.css) | Inspected; retained |
| [src/lib/admin-api.ts](../src/lib/admin-api.ts) | Inspected; retained |
| [src/lib/admin-styles.ts](../src/lib/admin-styles.ts) | Inspected; retained |
| [src/lib/api.ts](../src/lib/api.ts) | Changed |
| [src/lib/enquiry.ts](../src/lib/enquiry.ts) | Inspected; retained |
| [src/lib/event-gallery.ts](../src/lib/event-gallery.ts) | Inspected; retained |
| [src/lib/events.ts](../src/lib/events.ts) | Inspected; retained |
| [src/lib/order-types.ts](../src/lib/order-types.ts) | Inspected; retained |
| [src/lib/page-titles.ts](../src/lib/page-titles.ts) | Inspected; retained |
| [src/lib/partnerships.ts](../src/lib/partnerships.ts) | Created |
| [src/lib/public-events.ts](../src/lib/public-events.ts) | Created |
| [src/lib/qr-reader.ts](../src/lib/qr-reader.ts) | Inspected; retained |
| [src/lib/qr-ticket.ts](../src/lib/qr-ticket.ts) | Inspected; retained |
| [src/lib/resource-cache.ts](../src/lib/resource-cache.ts) | Changed |
| [src/lib/resource-id.ts](../src/lib/resource-id.ts) | Inspected; retained |
| [src/lib/theme.ts](../src/lib/theme.ts) | Inspected; retained |
| [src/lib/ticket-claim.ts](../src/lib/ticket-claim.ts) | Inspected; retained |
| [src/lib/ticket-status.ts](../src/lib/ticket-status.ts) | Inspected; retained |
| [src/lib/ui-styles.ts](../src/lib/ui-styles.ts) | Inspected; retained |
| [src/main.tsx](../src/main.tsx) | Inspected; retained |

### Shared and public components

| File | Audit status |
| --- | --- |
| [src/components/accountactivity.component.tsx](../src/components/accountactivity.component.tsx) | Changed |
| [src/components/accountheader.component.tsx](../src/components/accountheader.component.tsx) | Inspected; retained |
| [src/components/accountpurchases.component.tsx](../src/components/accountpurchases.component.tsx) | Inspected; retained |
| [src/components/accountstats.component.tsx](../src/components/accountstats.component.tsx) | Changed |
| [src/components/accountticketcard.component.tsx](../src/components/accountticketcard.component.tsx) | Inspected; retained |
| [src/components/brand.component.tsx](../src/components/brand.component.tsx) | Changed |
| [src/components/brandstrip.component.tsx](../src/components/brandstrip.component.tsx) | Inspected; retained |
| [src/components/contactform.component.tsx](../src/components/contactform.component.tsx) | Inspected; retained |
| [src/components/enquiryfields.component.tsx](../src/components/enquiryfields.component.tsx) | Inspected; retained |
| [src/components/eventbooking.component.tsx](../src/components/eventbooking.component.tsx) | Changed |
| [src/components/eventcard.component.tsx](../src/components/eventcard.component.tsx) | Changed |
| [src/components/eventcollection.component.tsx](../src/components/eventcollection.component.tsx) | Inspected; retained |
| [src/components/eventgallery.component.tsx](../src/components/eventgallery.component.tsx) | Inspected; retained |
| [src/components/eventpagination.component.tsx](../src/components/eventpagination.component.tsx) | Created |
| [src/components/events.component.tsx](../src/components/events.component.tsx) | Inspected; retained |
| [src/components/footer.component.tsx](../src/components/footer.component.tsx) | Inspected; retained |
| [src/components/guestrecipients.component.tsx](../src/components/guestrecipients.component.tsx) | Inspected; retained |
| [src/components/hero.component.tsx](../src/components/hero.component.tsx) | Changed |
| [src/components/homeabout.component.tsx](../src/components/homeabout.component.tsx) | Changed |
| [src/components/intheroom.component.tsx](../src/components/intheroom.component.tsx) | Inspected; retained |
| [src/components/nav.component.tsx](../src/components/nav.component.tsx) | Inspected; retained |
| [src/components/orderticketrow.component.tsx](../src/components/orderticketrow.component.tsx) | Inspected; retained |
| [src/components/pastevents.component.tsx](../src/components/pastevents.component.tsx) | Changed |
| [src/components/photolibrary.component.tsx](../src/components/photolibrary.component.tsx) | Changed |
| [src/components/photolibraryfilters.component.tsx](../src/components/photolibraryfilters.component.tsx) | Inspected; retained |
| [src/components/photoviewer.component.tsx](../src/components/photoviewer.component.tsx) | Inspected; retained |
| [src/components/profileavatar.component.tsx](../src/components/profileavatar.component.tsx) | Inspected; retained |
| [src/components/profileform.component.tsx](../src/components/profileform.component.tsx) | Changed |
| [src/components/profilemenu.component.tsx](../src/components/profilemenu.component.tsx) | Inspected; retained |
| [src/components/quantityselector.component.tsx](../src/components/quantityselector.component.tsx) | Inspected; retained |
| [src/components/resourcerefresh.component.tsx](../src/components/resourcerefresh.component.tsx) | Created |
| [src/components/reveal.component.tsx](../src/components/reveal.component.tsx) | Inspected; retained |
| [src/components/scrollstack.component.tsx](../src/components/scrollstack.component.tsx) | Inspected; retained |
| [src/components/scrolltotop.component.tsx](../src/components/scrolltotop.component.tsx) | Inspected; retained |
| [src/components/storypanel.component.tsx](../src/components/storypanel.component.tsx) | Inspected; retained |
| [src/components/themepicker.component.tsx](../src/components/themepicker.component.tsx) | Inspected; retained |
| [src/components/ticketrecipient.component.tsx](../src/components/ticketrecipient.component.tsx) | Inspected; retained |
| [src/components/upcomingevents.component.tsx](../src/components/upcomingevents.component.tsx) | Changed |

### Admin pages and components

| File | Audit status |
| --- | --- |
| [src/components/admin/confirmaction.component.tsx](../src/components/admin/confirmaction.component.tsx) | Inspected; retained |
| [src/components/admin/eventcategories.component.tsx](../src/components/admin/eventcategories.component.tsx) | Changed |
| [src/components/admin/eventdetails.component.tsx](../src/components/admin/eventdetails.component.tsx) | Inspected; retained |
| [src/components/admin/eventform.component.tsx](../src/components/admin/eventform.component.tsx) | Changed |
| [src/components/admin/eventgallery.component.tsx](../src/components/admin/eventgallery.component.tsx) | Inspected; retained |
| [src/components/admin/eventimage.component.tsx](../src/components/admin/eventimage.component.tsx) | Inspected; retained |
| [src/components/admin/eventphotolibrary.component.tsx](../src/components/admin/eventphotolibrary.component.tsx) | Inspected; retained |
| [src/components/admin/eventpicker.component.tsx](../src/components/admin/eventpicker.component.tsx) | Created |
| [src/components/admin/eventprices.component.tsx](../src/components/admin/eventprices.component.tsx) | Inspected; retained |
| [src/components/admin/feedback.component.tsx](../src/components/admin/feedback.component.tsx) | Inspected; retained |
| [src/components/admin/index.ts](../src/components/admin/index.ts) | Inspected; retained |
| [src/components/admin/modal.component.tsx](../src/components/admin/modal.component.tsx) | Inspected; retained |
| [src/components/admin/pageheading.component.tsx](../src/components/admin/pageheading.component.tsx) | Inspected; retained |
| [src/components/admin/pagination.component.tsx](../src/components/admin/pagination.component.tsx) | Inspected; retained |
| [src/components/admin/panel.component.tsx](../src/components/admin/panel.component.tsx) | Inspected; retained |
| [src/components/admin/resourcestate.component.tsx](../src/components/admin/resourcestate.component.tsx) | Inspected; retained |
| [src/components/admin/saleschart.component.tsx](../src/components/admin/saleschart.component.tsx) | Inspected; retained |
| [src/components/admin/searchform.component.tsx](../src/components/admin/searchform.component.tsx) | Inspected; retained |
| [src/components/admin/statcard.component.tsx](../src/components/admin/statcard.component.tsx) | Inspected; retained |
| [src/components/admin/statusbadge.component.tsx](../src/components/admin/statusbadge.component.tsx) | Inspected; retained |
| [src/components/admin/ticketdetails.component.tsx](../src/components/admin/ticketdetails.component.tsx) | Inspected; retained |
| [src/components/admin/ticketscanner.component.tsx](../src/components/admin/ticketscanner.component.tsx) | Inspected; retained |
| [src/components/admin/transactionbadge.component.tsx](../src/components/admin/transactionbadge.component.tsx) | Inspected; retained |
| [src/components/admin/transactiondetails.component.tsx](../src/components/admin/transactiondetails.component.tsx) | Inspected; retained |
| [src/pages/admin/customers.page.tsx](../src/pages/admin/customers.page.tsx) | Inspected; retained |
| [src/pages/admin/dashboard.page.tsx](../src/pages/admin/dashboard.page.tsx) | Changed |
| [src/pages/admin/emails.page.tsx](../src/pages/admin/emails.page.tsx) | Inspected; retained |
| [src/pages/admin/events.page.tsx](../src/pages/admin/events.page.tsx) | Changed |
| [src/pages/admin/overview.page.tsx](../src/pages/admin/overview.page.tsx) | Inspected; retained |
| [src/pages/admin/scanner.page.tsx](../src/pages/admin/scanner.page.tsx) | Inspected; retained |
| [src/pages/admin/tickets.page.tsx](../src/pages/admin/tickets.page.tsx) | Changed |
| [src/pages/admin/transactions.page.tsx](../src/pages/admin/transactions.page.tsx) | Inspected; retained |

### Public, account, and authentication pages

| File | Audit status |
| --- | --- |
| [src/pages/about.page.tsx](../src/pages/about.page.tsx) | Changed |
| [src/pages/account.page.tsx](../src/pages/account.page.tsx) | Changed |
| [src/pages/auth.page.tsx](../src/pages/auth.page.tsx) | Inspected; retained |
| [src/pages/checkin.page.tsx](../src/pages/checkin.page.tsx) | Inspected; retained |
| [src/pages/collaborate.page.tsx](../src/pages/collaborate.page.tsx) | Changed |
| [src/pages/contact.page.tsx](../src/pages/contact.page.tsx) | Changed |
| [src/pages/event.page.tsx](../src/pages/event.page.tsx) | Inspected; retained |
| [src/pages/events.page.tsx](../src/pages/events.page.tsx) | Inspected; retained |
| [src/pages/home.page.tsx](../src/pages/home.page.tsx) | Inspected; retained |
| [src/pages/liveevent.page.tsx](../src/pages/liveevent.page.tsx) | Changed |
| [src/pages/notfound.page.tsx](../src/pages/notfound.page.tsx) | Inspected; retained |
| [src/pages/order.page.tsx](../src/pages/order.page.tsx) | Changed |
| [src/pages/password-recovery.page.tsx](../src/pages/password-recovery.page.tsx) | Inspected; retained |
| [src/pages/payment.page.tsx](../src/pages/payment.page.tsx) | Changed |
| [src/pages/ticket.page.tsx](../src/pages/ticket.page.tsx) | Changed |
| [src/pages/ticketclaim.page.tsx](../src/pages/ticketclaim.page.tsx) | Inspected; retained |

### Configuration and documentation

Reviewed `AGENTS.md`, `package.json`, lockfile metadata in `package-lock.json`, `vite.config.ts`, `tailwind.config.js`, `eslint.config.js`, all three `tsconfig` files, `vercel.json`, `index.html`, `.gitignore`, `.nvmrc`, and `README.md`. The README links to this audit. The audit records both passes.

### Follow-up backend scope

| File | Follow-up outcome |
| --- | --- |
| [server/app/api/routes/admin.py](../../server/app/api/routes/admin.py) | Added authenticated lightweight event options |
| [server/app/model.py](../../server/app/model.py) | Added response-only schemas; no migration |
| [server/tests/test_events_admin.py](../../server/tests/test_events_admin.py) | Added targeted integration coverage; PostgreSQL cases require disposable database |
| [server/README.md](../../server/README.md) | Documented endpoint and rollout order |

Also reinspected `server/app/main.py`, `app/core/config.py`, `app/core/db.py`, `app/core/rate_limit.py`, `app/api/deps.py`, public event/payment/user/operations/order routes, payment/ticket/notification services, and `tests/conftest.py`/`tests/test_request_handling.py`. Existing server protections and request timing were retained; dotenv files were excluded.
