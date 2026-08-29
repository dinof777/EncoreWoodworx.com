/**
 * Access policy for the frozen design mock-ups under `/preview/*`.
 *
 * These are alternate visual directions kept from the design process. They are
 * not public content and were never meant to be — `app/robots.ts` has always
 * carried `Disallow: /preview/`, and `app/sitemap.ts` has always omitted them.
 * But robots.txt is only a request to well-behaved crawlers: anyone with the
 * address could still open them, and both answered HTTP 200 on the live site.
 *
 * This module is the enforcement that was missing. It is deliberately free of
 * any `next/*` import so the policy can be tested directly, and so `proxy.ts`
 * stays the thin adapter the Next docs ask for.
 *
 * The mock-ups are hidden, not deleted. Set `ENCORE_SHOW_PREVIEWS=1` in a local
 * `.env.local` and `npm run dev` serves them again, unchanged.
 */

const PREVIEW_PREFIX = "/preview";

/** True when `pathname` is the preview index or anything beneath it. */
export function isPreviewPath(pathname: string): boolean {
  const path = pathname.toLowerCase();
  // Guard the prefix as a whole path segment, so `/previews` and
  // `/preview-of-the-shop` — which are ordinary pages — are left alone.
  return path === PREVIEW_PREFIX || path.startsWith(`${PREVIEW_PREFIX}/`);
}

/**
 * The response to serve for `pathname`, or `null` to let the request continue.
 *
 * 404 rather than 403: a visitor who guesses the address learns nothing about
 * whether the page exists, and a crawler that ignored robots.txt records a dead
 * address instead of a live one.
 */
export function previewGateResponse(
  pathname: string,
  env: { ENCORE_SHOW_PREVIEWS?: string } = {},
): Response | null {
  if (env.ENCORE_SHOW_PREVIEWS === "1") return null;
  if (!isPreviewPath(pathname)) return null;

  return new Response("Not Found", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      // Belt and braces alongside robots.txt, for anything that fetched the
      // address directly without reading it.
      "x-robots-tag": "noindex, nofollow",
      "cache-control": "no-store",
    },
  });
}
