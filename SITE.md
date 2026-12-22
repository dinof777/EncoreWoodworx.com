# Encore Woodworx — Site Architecture

Internal map of every route, where its data comes from, and which modules matter.
The dev-facing companion to `/llms.txt` (which is the *external* manifest) and
`DESIGN.md` (which is the visual system). Keep this current when routes, data
sources, or integrations change.

**Canonical host:** `https://www.encorewoodworx.com`. The apex 307s to `www`, so every URL
the site publishes (sitemap, robots, llms.txt, `metadataBase`, schema) uses `www` — pointing
Google at a redirecting host is a wasted hop. `florabrothers.com` 308s here, path preserved.

**Stack:** Next.js 16.2.4 (App Router) · React 19.2 · Tailwind CSS v4 · Framer Motion 12 ·
TypeScript 5. No database. Deployed on Vercel, served at the canonical host above.

---

## Target area

Who it is for: people who want a custom piece made (epoxy river tables, live-edge furniture, barn doors, countertops, wood and steel railings). Where: Fort Lauderdale and South Florida for delivery and installation; shipped nationwide through Etsy.

---

## Routes

### `app/(main)/` — the public site
All wrapped by `app/(main)/layout.tsx`, which supplies `<Nav>` and `<Footer>`.

| Route | File | Rendering | Data source |
|---|---|---|---|
| `/` | `page.tsx` | ISR, 1h | `getListings()` → hero slideshow images |
| `/services` | `services/page.tsx` | Static | `SERVICES` from `lib/business.ts` (8 items) |
| `/shop` | `shop/page.tsx` | ISR, 1h | `getListings()` |
| `/shop/[slug]` | `shop/[slug]/page.tsx` | SSG + ISR, 1h | `getListingBySlug()`, `getListingSlugs()` |
| `/shop-tips` | `shop-tips/page.tsx` | Static | `getAllPosts()` |
| `/shop-tips/[slug]` | `shop-tips/[slug]/page.tsx` | SSG | `getPostBySlug()` |
| `/contact` | `contact/page.tsx` | Static | — (form posts to `/api/contact`) |
| `/basket` | `basket/page.tsx` | Static | Client-side basket state |
| `/live-blended` | `live-blended/page.tsx` | ISR, 1h | Story page for the step-parent tee designs |

### `app/(preview)/` — design explorations
`/preview/editorial` and `/preview/scandi` are frozen V2/V3 aesthetic mockups with
their **own hardcoded palettes** — they deliberately do *not* consume the design
tokens, so a token change must not be "fixed" into them. `PreviewSwitcher` renders
the V1/V2/V3 pill, but only on `/preview*` paths. Excluded from indexing via
`robots.ts` — **and blocked outright** by `proxy.ts`, which answers 404 to `/preview`
and everything beneath it. robots.txt was only ever a request to well-behaved crawlers;
before that gate both mock-ups served full 200 HTML to anyone holding the URL.
`ENCORE_SHOW_PREVIEWS=1` in `.env.local` serves them again locally, unchanged.

### Machine-facing routes
| Route | File | Purpose |
|---|---|---|
| `/llms.txt` | `app/llms.txt/route.ts` | AI-crawler manifest. Built from `lib/publicPages.ts`, `lib/etsy` and `lib/blog`; page links go to the Markdown copies. |
| `/<page>.md` | `app/md/[...path]/route.ts` | Markdown copy of each public page (`/index.md` is home). Rewritten there by `next.config.ts`; unlisted addresses are 404. |
| `/sitemap.xml` | `app/sitemap.ts` | Every page on `lib/publicPages.ts`. A last-changed date only on posts. |
| `/robots.txt` | `app/robots.ts` | Allows all, disallows `/preview/`, points at the sitemap. |
| `/api/contact` | `app/api/contact/route.ts` | `POST` project inquiry → Apps Script intake. |
| `/api/newsletter` | `app/api/newsletter/route.ts` | `POST` newsletter signup → Apps Script intake. |

### Route gating — `proxy.ts`
Next 16 renamed the `middleware` file convention to **`proxy`**; a `middleware.ts` in this
repo would be silently ignored. `proxy.ts` at the repo root is a thin adapter whose matcher
is scoped to `/preview` and `/preview/:path*` only — every other route skips it entirely.
The policy itself lives in `lib/previewGate.ts`, a plain module with no `next/*` import, so
it is testable under the Node test runner without a bundler.

---

## Data model

There is **no database**. Four sources, none of them a database:

### 1. Etsy catalogue — `lib/etsy.ts`
The shop is a **read-only mirror of the Etsy public RSS feed**
(`https://www.etsy.com/shop/<SHOP>/rss`), parsed with `fast-xml-parser`. Not the
Etsy API.

```
EtsyListing = { id, title, slug, priceUsd, priceLabel, imageUrl, etsyUrl,
                description, descriptionPlain, publishedAt, kind, madeToOrder }
ListingKind = "woodworking" | "apparel" | "other"
```

- `getListings()` — fetch + normalize, `revalidate: 3600`, cache tag `etsy-listings`.
  Returns `[]` on any failure; every consumer must handle the empty case.
- `getListingBySlug(slug)`, `getListingSlugs()`, `shopUrl`
- Slugs are derived from the title. **Collisions get the listing id appended**, so a
  slug is not stable if a duplicate title appears or disappears.
- `lib/etsy-stub.ts` holds fixture listings, used only by the preview routes.

### 2. Shop-tips posts — `lib/blog.ts`
Flat JSON files in `data/posts/*.json`, read from disk at build time.

```
BlogPost = { slug, title, category, date, cover?, excerpt?, body[], products[]?, sourceUrl? }
```

`getAllPosts()` (sorted newest-first), `getPostBySlug(slug)`, `formatDate(iso)`.

### 3. Workshop photography — `lib/photos.ts`
`photos/` is the drop folder and `photos/processed/` the archive of originals already
handled — both are gitignored, and both count as sources, so an output is only deleted
when its original is in neither. `npm run photos` writes optimised WebP plus
`public/photos/manifest.json`, which `lib/photos.ts` imports at build time.

`getPhotos()` returns the library, `shufflePhotos(seed)` the whole thing in a deterministic
order, `pickPhotos(seed, n)` a stable slice. **Never use `Math.random` in any of them** —
it would be a hydration mismatch. `rotationBucket()` returns an hour-stamp for seeding and
is server-only: it is safe because the chosen order is baked into ISR-cached HTML that the
client hydrates. Every page rendering a `PageHeroPhoto` therefore exports
`revalidate = 3600`; without it the choice freezes at build time.

### 4. Project basket — client only
`components/BasketProvider.tsx` — React context over `localStorage`, key
`ew_basket_v1`. `BasketItem = { id, slug, title, priceLabel, imageUrl, addedAt }`.
Exposes `add / remove / clear / has` via `useBasket()`. Nothing server-side; the
basket is only serialized when the inquiry form posts it.

---

## Integrations

| What | Status |
|---|---|
| **Etsy** | Public RSS only. `ETSY_SHOP_NAME` (defaults to `florabrofurnishings`). `ETSY_API_KEY` and `ETSY_SHARED_SECRET` are present in `.env.local` but **currently unread by any code** — the site does not call the Etsy API. |
| **Checkout** | Entirely off-site. Every purchase path terminates at Etsy. There is no cart, no payment code, and no PCI surface in this repo. |
| **Photography** | 63 owned photos in `public/photos/`, generated from the `photos/` drop folder by `npm run photos`. Etsy's CDN (`i.etsystatic.com`) still backs catalogue imagery and is the hero fallback when no owned photos exist. |
| **Gallery** | An external Google Photos album, linked from the homepage and contact page. |
| **Search / Google** | `components/BusinessSchema.tsx` emits LocalBusiness JSON-LD from `lib/business.ts`. `florabrothers.com` 308-redirects to the brand domain via `next.config.ts`, retiring the legacy name. |
| **Email / CRM** | Google Apps Script web app writing to a Sheet + emailing a notification. See below. |

### Form intake — `/api/contact` and `/api/newsletter`

Both post to a **Google Apps Script web app** (`scripts/apps-script/Code.gs`), deployed
from the Google Sheet it writes to. It appends a row to a per-type tab (*Project Inquiries*
and *Newsletter*) and emails a notification. **Live and verified end to end** — local and
production, with and without a basket. Setup steps are in the script's own header comment.

**The script and Sheet are shared with `sfci-website`.** Every submission carries a `site`
label (`SITE_LABEL` in `lib/intake.ts`, `"Encore Woodworx"` here), which titles the
notification email and lands in a **Site** column — the last column on each tab, so nothing
already written moves. A submission with no `site` is treated as *Encore Woodworx*, which is
exactly how the script behaved before the field existed. See `docs/INTAKE_MULTI_SITE.md`.

```
APPS_SCRIPT_INTAKE_URL      the web app's /exec URL
APPS_SCRIPT_INTAKE_SECRET   shared secret, must match SHARED_SECRET in the script
```

Unset, both routes report it rather than pretending: `/api/contact` answers 502 and tells
the visitor to email directly, `/api/newsletter` answers 503 and the form says the list
isn't open yet. **Neither route may ever return ok for a delivery that did not happen** —
that was the original bug and it silently lost leads.

*Why not a Google Form?* Posting to a form's `/formResponse` endpoint is the usual trick
and it no longer works: two separately created, publicly viewable forms both returned 400
to every submission, including a byte-identical browser replay with fresh `fbzx`, cookies,
user-agent and referer. Google blocks programmatic submission. Apps Script web apps are a
supported POST target.

Validation before anything is delivered: email format, `name` ≤ 200 chars, `message` ≤
5000, `basket` ≤ 50 entries, and a rejection when both message and basket are empty.

**The notification email can fail on its own, and says so.** The script writes the row
first — that is the durable record — then mails Dino. If only the mail fails, failing the
request would tell a visitor their enquiry was lost when it had in fact landed. So the
request still succeeds, and the script returns `notified: false` alongside `ok: true`;
`deliverIntake` passes that through and both routes log it at **error** level. A script
deployed before the field simply omits it, which reads as *unknown*, never as *failed* —
the two sides can be redeployed in either order.

### What the routes log

Never the enquirer. Every intake log line is built by `intakeLog()` in `lib/logSafe.ts`,
which drops any key not on its allowlist (`messageLength`, `basketCount`, `source`,
`status`, `notified`), replaces `email` with `ref` — a truncated SHA-256 fingerprint that
correlates two lines about one submission without being the address — and runs any free-text
`reason` through `redact()`. That matters because a `reason` is not always ours: it can be
whatever the Apps Script endpoint returned, and a Google exception quotes the value it
choked on. The script redacts at its end too, so the address is stripped on both sides.

`lib/__tests__/logSafe.test.ts` enforces this by *reading the route source*: it discovers
every directory under `app/api/` from the filesystem, extracts each `console.*` call, blanks
the `intakeLog(...)`/`redact(...)` spans, and fails if `email`, `name`, `message`, `phone` or
`body` survives anywhere in what is left — the human message string included. A third form
added later is covered the day it lands.

---

## Key modules

| Module | Role |
|---|---|
| `components/Nav.tsx` | Sticky header, lockup, desktop nav (lg+), basket count. Server component |
| `components/MobileMenu.tsx` | The `lg:hidden` dropdown. Client, because a `<details>` has no reason to close itself under client-side routing — it closes on tap, route change, Escape and outside tap |
| `components/Footer.tsx` | Motto (1 of its 2 sitewide placements), links, hours |
| `components/Section.tsx` | `Section`, `SectionHeader`, `Eyebrow` — the page rhythm primitives |
| `components/HeroSlideshow.tsx` | Crossfading homepage hero with the scrim + grain overlays |
| `components/BasketProvider.tsx` | Basket context (see above) |
| `components/BasketView.tsx`, `BasketInquiryForm.tsx`, `BasketButton.tsx`, `AddToProjectButton.tsx` | The project-basket flow |
| `components/ContactForm.tsx` | The `/contact` page form → `POST /api/contact` |
| `components/NewsletterForm.tsx` | The footer signup → `POST /api/newsletter`. Distinguishes a 503 (no list yet) from a real failure and says which |
| `components/SpamGuardFields.tsx` | `useSpamGuard` + `HoneypotField` — the hidden field and the on-screen timer every public form sends |
| `components/PreviewSwitcher.tsx` | V1/V2/V3 pill, renders only under `/preview` |
| `components/BusinessSchema.tsx` | LocalBusiness JSON-LD. No `address`/`telephone` — the site publishes neither, and inventing them would feed Google claims the business has not made |
| `lib/business.ts` | Single source of truth for shop facts and the service list; the `/services` page and the schema both read it so they cannot drift |
| `lib/intake.ts` | `deliverIntake()` — the one path to the Apps Script endpoint. Owns `SITE_LABEL` and turns the script's answer into `{ ok, notified }` |
| `lib/spam.ts` | `screen()` — honeypot, submission timing and content heuristics. Returns *silent* (drop, answer ok) or *loud* (400 with a way through) |
| `lib/logSafe.ts` | `intakeLog()` / `emailRef()` / `redact()` — builds the object half of every intake log line. Allowlisted keys only, so an unrecognised field fails closed |
| `lib/previewGate.ts` | The `/preview` access policy `proxy.ts` adapts. No `next/*` import, so it is directly testable |
| `components/PageHeroPhoto.tsx` | Photo backdrop for a section hero. Renders nothing when the library is empty. Needs `isolate` on the host `<section>` — it layers at `-z-10` like the glow overlays |

## Styles

See `DESIGN.md` for the token values. Structure:
`app/globals.css` (wiring only) → `styles/tokens/index.css` → `styles/base.css`
(`@layer base`) → `styles/components.css` (`@layer components`).

Two rules that bite: never `@import` a font from a CDN (`next/font` already loads
Inter, Cormorant and Fraunces in `app/layout.tsx`), and never name a token after a
Tailwind scale you did not mean to replace — token files are unlayered and imported
after Tailwind, so they silently win.

### Verifying responsive behaviour

Browser-extension tooling resizes the window without changing the CSS viewport, so it
cannot check breakpoints. Drive Chrome over CDP with `Emulation.setDeviceMetricsOverride`
instead — that is what caught the header overflowing by 11px at exactly 768px, which is
why the desktop nav switches on at `lg` rather than `md`. Layout is verified clean at
320 / 375 / 414 / 640 / 768 / 820 / 1024 / 1280.

**The same trap catches headless screenshots, and it lies in the alarming direction.**
`--window-size=390,844` does not give a 390px CSS viewport: headless Chrome enforces a
minimum window width of about 500px on macOS, so the page lays out at 500px and the capture
then crops to 390 — which looks exactly like clipped text and broken CSS. Measured
2026-08-31 on `/contact`: `--window-size` alone reported a 500px-wide page with the hero
heading cut mid-word, while `Emulation.setDeviceMetricsOverride` on the same page reported
`scrollWidth` 390 and **zero** overflowing elements. Set the device metrics before
navigating, or you will file a bug against a page that is fine.

## Tests

`npm test` → `node --experimental-strip-types --test lib/__tests__/*.test.ts`.
**91 tests, 0 failures**, run 2026-08-31.

**There is no vitest here** and it is not a dependency — reaching for it produces a failure
that says nothing about the code. The runner is Node's own, with TypeScript stripped rather
than compiled, which has two consequences worth knowing: bare `next/server` does not resolve
outside a bundler, and there is no JSX transform. So policy that needs testing lives in a
plain `lib/*.ts` — `previewGate.ts`, `logSafe.ts`, `spam.ts` — and `proxy.ts` and the route
handlers stay thin adapters over it.

| Suite | Covers |
|---|---|
| `lib/__tests__/spam.test.ts` | `screen()` — honeypot, timing, and the real-enquiry cases that must never be blocked |
| `lib/__tests__/logSafe.test.ts` | `emailRef` / `redact` / `intakeLog`, plus the source-reading guard over every `app/api/*` route described above |
| `lib/__tests__/previewGate.test.ts` | `/preview` is 404 and the public routes still are not, discovering the guarded paths from the `(preview)` route group rather than a hardcoded pair |
| `lib/__tests__/intakeSite.test.ts` | The `site` label end to end, and that a Sheet predating the column is extended rather than shifted |
| `lib/__tests__/intakeNotify.test.ts` | A failed notification: row still written, `notified: false` returned, nothing personal in the log, and an older deployment's silence not read as failure |

`lib/__tests__/helpers/appsScript.ts` is a helper, not a suite — it sits in a subdirectory so
the glob above does not pick it up. It evaluates the **real** `scripts/apps-script/Code.gs`
with `SpreadsheetApp`, `MailApp`, `ContentService` and `console` stubbed, so the deployed
logic is what is under test; a re-typed copy would pass while the script drifted.

## Conventions

- Colours are consumed as `bg-[color:var(--token)]`, not via Tailwind colour
  utilities, throughout `app/` and `components/`. A palette change in
  `styles/tokens/colors.css` therefore propagates everywhere on its own.
- Markdown is **gitignored by default** so agent-guidance files (`CLAUDE.md`,
  `AGENTS.md`) never ship in this public repo. Project documentation — `README.md`,
  `DESIGN.md`, this file, and `.design/**/*.md` — is opted back in by negation rules
  in `.gitignore`. Add a new doc there if it is meant to be public.
- `docs/` holds the write-ups for individual fixes (`FIX_LOGGED_EMAILS.md`,
  `FIX_PUBLIC_MOCKUPS.md`, `INTAKE_MULTI_SITE.md`). `STATUS.md` is the board — what is in
  flight and what is waiting on Dino. Neither is in the `.gitignore` allowlist, so a new
  doc needs `git add -f` or an allowlist entry or it silently never ships.
- Voice is first-person singular: one maker, not "we". `/llms.txt` carries an
  explicit note telling crawlers the older "five brothers" framing is obsolete.

## Roadmap

1. A vector logo. `public/logo.png` is a 490 KB opaque raster; dark placements need
   `filter: invert(1)` and it muddies below ~48px.
2. Coverage for the pages. The suites above cover `lib/` policy; nothing exercises a
   rendered route, and the Node runner has no JSX transform, so that needs a different tool.
3. The intake's shared secret is the only thing protecting the Sheet from anyone who finds
   the `/exec` URL. Rotate it in the script and both env locations if it is ever exposed.
