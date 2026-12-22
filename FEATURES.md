# Features

What this repo already has. One line per thing: name, what it does, file path. Update this file in the same pull request that adds, changes, or removes a feature.

## Pages/routes

- Home — workshop homepage with hero, story, crafts, process, and newsletter — `app/(main)/page.tsx`
- Services — published service list — `app/(main)/services/page.tsx`
- Shop — live catalogue grid, with an empty state when the feed fails — `app/(main)/shop/page.tsx`
- Listing — one catalogue item, with add-to-project and related pieces — `app/(main)/shop/[slug]/page.tsx`
- Shop tips — index of workshop posts — `app/(main)/shop-tips/page.tsx`
- Shop tip — one workshop post — `app/(main)/shop-tips/[slug]/page.tsx`
- Contact — inquiry page with hours and location — `app/(main)/contact/page.tsx`
- Basket — review saved pieces and send them as one project — `app/(main)/basket/page.tsx`
- Live Blended — side-project story and related apparel — `app/(main)/live-blended/page.tsx`
- Main layout — public chrome: navigation and footer — `app/(main)/layout.tsx`
- Root layout — fonts, default metadata, basket provider, and business schema — `app/layout.tsx`
- Editorial preview — frozen alternate homepage, not linked from the public site — `app/(preview)/preview/editorial/page.tsx`
- Scandi preview — frozen alternate homepage, not linked from the public site — `app/(preview)/preview/scandi/page.tsx`
- llms.txt — crawler manifest built from the page list, with links to the Markdown copies — `app/llms.txt/route.ts`
- Public page list — one list of public pages that drives llms.txt, the Markdown copies and the sitemap — `lib/publicPages.ts`
- Markdown copies — every public page at its address plus `.md` — `app/md/[...path]/route.ts`
- Page wording — copy shared by the pages and their Markdown copies — `lib/content.ts`
- Sitemap — every page on the public page list — `app/sitemap.ts`
- Robots — allows the public site and disallows `/preview/` — `app/robots.ts`
- Preview gate — answers 404 for `/preview` unless the local show-previews flag is set — `proxy.ts`

## Controls/forms

- Contact form — name, email, and message posted to the inquiry endpoint — `components/ContactForm.tsx`
- Basket inquiry form — the same inquiry with the saved pieces attached — `components/BasketInquiryForm.tsx`
- Newsletter form — email signup posted to the newsletter endpoint — `components/NewsletterForm.tsx`
- Spam guard — hidden honeypot and on-screen timer used by every public form — `components/SpamGuardFields.tsx`
- Add to project — adds or removes a listing in the basket — `components/AddToProjectButton.tsx`
- Basket button — header link that shows the saved-item count — `components/BasketButton.tsx`

## API endpoints

- Contact API — `POST` accepts a project inquiry; `GET` returns a short hint — `app/api/contact/route.ts`
- Newsletter API — `POST` accepts an email signup — `app/api/newsletter/route.ts`

## Scripts/jobs

- dev — runs the local Next.js server — `package.json`
- build — production build — `package.json`
- start — serves the production build — `package.json`
- lint — runs ESLint — `package.json`
- test — Node test runner for the policy suites under `lib/__tests__/` — `package.json`
- photos — resizes the photo drop folder, writes WebP, and strips embedded metadata — `scripts/photos.mjs`
- Intake script — web app that appends a sheet row and sends a notification — `scripts/apps-script/Code.gs`

## Shared components

- Nav — sticky header and primary links — `components/Nav.tsx`
- Mobile menu — small-screen navigation — `components/MobileMenu.tsx`
- Footer — explore links, hours, social links, and motto — `components/Footer.tsx`
- Section — `Section`, `SectionHeader`, and `Eyebrow` — `components/Section.tsx`
- Hero slideshow — crossfading homepage hero — `components/HeroSlideshow.tsx`
- Page hero photo — photo backdrop for a section hero — `components/PageHeroPhoto.tsx`
- Basket provider — client basket stored in local storage, via `useBasket` — `components/BasketProvider.tsx`
- Basket view — lists saved pieces and hosts the inquiry — `components/BasketView.tsx`
- Preview switcher — variant pill rendered only on preview paths — `components/PreviewSwitcher.tsx`
- Business schema — LocalBusiness JSON-LD from the shop facts — `components/BusinessSchema.tsx`

## Config/integrations

- Next config — permanent redirect from the legacy host, and allowed remote image hosts — `next.config.ts`
- TypeScript config — `tsconfig.json`
- PostCSS — Tailwind processing — `postcss.config.mjs`
- ESLint config — Next.js core-web-vitals and TypeScript — `eslint.config.mjs`
- Global stylesheet — imports Tailwind, tokens, base, and component styles; holds no design values — `app/globals.css`
- Design tokens — color, type, spacing, and effects — `styles/tokens/index.css`
- Base styles — element defaults — `styles/base.css`
- Component styles — shared `.btn` and `.input` classes — `styles/components.css`
- Catalogue client — read-only public shop RSS feed — `lib/etsy.ts`
- Catalogue fixtures — static listings used only by the preview pages — `lib/etsy-stub.ts`
- Posts loader — reads flat JSON posts from disk — `lib/blog.ts`
- Photo library — reads the generated photo manifest — `lib/photos.ts`
- Shop facts — name, services, hours, canonical URL, and public profiles — `lib/business.ts`
- Intake client — the one delivery path from a form to the intake endpoint — `lib/intake.ts`
- Spam policy — honeypot, timing, and content checks — `lib/spam.ts`
- Safe logs — allowlisted fields for intake log lines — `lib/logSafe.ts`
- Preview policy — decides whether a `/preview` path is served — `lib/previewGate.ts`
- Runtime settings — shop name (`lib/etsy.ts`), intake URL and secret (`lib/intake.ts`), and the show-previews flag (`proxy.ts`) — environment variables, no values in source
