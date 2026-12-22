import { BUSINESS } from "@/lib/business";
import { getPublicPages } from "@/lib/publicPages";

/**
 * The Markdown copy of a public page. next.config.ts rewrites /<page>.md here
 * (/index.md is the home page). Anything not in lib/publicPages.ts is a 404.
 */

export const revalidate = 3600;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const joined = (await params).path.join("/");
  const path = joined === "index" ? "/" : `/${joined}`;
  const page = (await getPublicPages()).find((p) => p.path === path);
  if (!page) return new Response("Not Found", { status: 404 });

  return new Response(page.markdown(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      Link: `<${BUSINESS.url}${path === "/" ? "/" : path}>; rel="canonical"`,
    },
  });
}
