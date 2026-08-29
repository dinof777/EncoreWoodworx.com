import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { previewGateResponse } from "@/lib/previewGate";

/**
 * Next 16 renamed the `middleware` file convention to `proxy`
 * (node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md).
 *
 * Its only job here is to keep the frozen design mock-ups under `/preview/*`
 * off the public site. The policy itself lives in `lib/previewGate.ts` so it
 * can be tested without a running server; this file stays the thin adapter the
 * docs ask for ("you should not attempt relying on shared modules or globals").
 */
export function proxy(request: NextRequest) {
  const blocked = previewGateResponse(
    request.nextUrl.pathname,
    { ENCORE_SHOW_PREVIEWS: process.env.ENCORE_SHOW_PREVIEWS },
  );
  return blocked ?? NextResponse.next();
}

export const config = {
  // The preview index and everything beneath it. Scoped this tightly on
  // purpose: every other route on the site skips the proxy entirely and is
  // unaffected by it.
  matcher: ["/preview", "/preview/:path*"],
};
