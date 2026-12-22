> DRAFT — for the owner to correct

# Patterns

One approved way for each common piece. Point new work at the reference file. Do not add a second implementation.

## Approved way

- Page sections (`Section`, `SectionHeader`, `Eyebrow`) — `components/Section.tsx`
- Public page chrome (nav and footer) — `app/(main)/layout.tsx`
- Buttons and text fields (`.btn`, `.input`) — `styles/components.css`
- Design tokens — `styles/tokens/index.css`
- Fonts — `app/layout.tsx` (`next/font` only; no extra font import)
- Shop facts (name, services, hours, canonical URL, profiles) — `lib/business.ts`
- Catalogue reads — `lib/etsy.ts` (public shop RSS). Preview fixtures only: `lib/etsy-stub.ts`
- Posts — `lib/blog.ts` reading `data/posts/`
- Photos on pages — `lib/photos.ts`. The processing job is `scripts/photos.mjs`
- Basket state — `components/BasketProvider.tsx` (`useBasket`)
- Add a listing to the basket — `components/AddToProjectButton.tsx`
- Basket count in the header — `components/BasketButton.tsx`
- Spam fields on a form — `components/SpamGuardFields.tsx`
- Spam decision — `lib/spam.ts` (`screen`)
- Form delivery — `lib/intake.ts` (`deliverIntake`)
- Intake logs — `lib/logSafe.ts` (`intakeLog`)
- Project inquiry endpoint — `app/api/contact/route.ts`
- Newsletter endpoint — `app/api/newsletter/route.ts`
- LocalBusiness JSON-LD — `components/BusinessSchema.tsx` (reads `lib/business.ts`)
- Preview access — `lib/previewGate.ts`. `proxy.ts` is only the adapter
- Tests — `npm test` in `package.json`; policy cases live in `lib/__tests__/`

## Public pages

A new public page goes on the list in `lib/publicPages.ts`, with its wording in `lib/content.ts` so the page and its `.md` copy read the same text. Its `metadata` uses `pageAlternates(path)`.

## Duplicates to consolidate

- Project inquiry UI is built twice. `components/ContactForm.tsx` and `components/BasketInquiryForm.tsx` both collect name, email, and notes, attach the spam guard, and `POST /api/contact`. The basket should be a payload on one form.
- Email format is checked three ways: `EMAIL_RE` in `app/api/contact/route.ts`, the same expression in `app/api/newsletter/route.ts`, and a different expression in `components/NewsletterForm.tsx`.
- The canonical site URL is copied in `lib/business.ts`, `app/layout.tsx`, `app/robots.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts`, and `next.config.ts`. `lib/publicPages.ts` reads it from `lib/business.ts`.
- The service list exists twice: `SERVICES` in `lib/business.ts` (used by `/services` and the schema) and the `crafts` array in `app/(main)/page.tsx`.
- Workshop hours are hardcoded in `components/Footer.tsx` and `lib/content.ts` as well as `BUSINESS.hours` in `lib/business.ts`.
- Primary links are listed in `components/Nav.tsx` and again in `components/Footer.tsx`.
- The motto string is copied in `lib/content.ts`, `components/Footer.tsx`, and `app/llms.txt/route.ts`.
- The external gallery URL is copied in `components/Nav.tsx`, `components/Footer.tsx`, `app/(main)/page.tsx`, `app/(main)/services/page.tsx`, `app/(main)/contact/page.tsx`, `app/llms.txt/route.ts`, and `app/(preview)/preview/scandi/page.tsx`.
- Social profile URLs are hardcoded in `components/Footer.tsx` and also stored on `BUSINESS.sameAs` in `lib/business.ts`.
- `EtsyListing` is declared in both `lib/etsy.ts` and `lib/etsy-stub.ts` (the stub type is narrower).
- `slugify` is implemented in both `lib/etsy.ts` and `scripts/photos.mjs`.
- Two frozen homepage mockups: `app/(preview)/preview/editorial/page.tsx` and `app/(preview)/preview/scandi/page.tsx`. The public site is the live pages. Do not add a third preview.
