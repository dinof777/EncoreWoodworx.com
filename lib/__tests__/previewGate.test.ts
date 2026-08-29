import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { previewGateResponse, isPreviewPath } from "../previewGate.ts";

const APP = join(import.meta.dirname, "..", "..", "app");

/**
 * Every route that lives under the `(preview)` route group. Discovered from the
 * filesystem rather than hardcoded, so a mock-up added later is covered the day
 * it lands instead of the day someone remembers to update this list.
 */
function previewRoutes(): string[] {
  const root = join(APP, "(preview)", "preview");
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => `/preview/${e.name}`);
}

/** The real, public pages. These must keep working — the gate must not over-block. */
const PUBLIC_ROUTES = [
  "/",
  "/services",
  "/shop",
  "/shop/hot-sauce-bottle-display-rack",
  "/shop-tips",
  "/shop-tips/a-shop-vac-that-actually-sucks",
  "/contact",
  "/basket",
  "/live-blended",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/api/contact",
  "/api/newsletter",
];

/** Production: the flag is simply absent. */
const PROD_ENV = {};

test("the design mock-ups are not publicly reachable", async (t) => {
  const routes = previewRoutes();

  await t.test("there are mock-up routes to guard in the first place", () => {
    assert.ok(
      routes.length >= 2,
      `expected the (preview) route group to hold mock-ups, found: ${JSON.stringify(routes)}`,
    );
  });

  for (const route of routes) {
    await t.test(`blocks ${route}`, () => {
      const res = previewGateResponse(route, PROD_ENV);
      assert.ok(res, `${route} was allowed through — it is publicly reachable`);
      assert.equal(res.status, 404);
      assert.equal(res.headers.get("x-robots-tag"), "noindex, nofollow");
    });

    await t.test(`blocks ${route} however it is spelled`, () => {
      for (const variant of [
        `${route}/`,
        `${route}?utm_source=x`.split("?")[0], // query is stripped before the gate
        route.toUpperCase(),
        `${route}/deeper`,
      ]) {
        assert.ok(
          previewGateResponse(variant, PROD_ENV),
          `${variant} slipped past the gate`,
        );
      }
    });
  }

  await t.test("the bare /preview index is blocked too", () => {
    assert.ok(previewGateResponse("/preview", PROD_ENV));
    assert.ok(previewGateResponse("/preview/", PROD_ENV));
  });
});

test("the real pages are still reachable — the gate must not over-block", async (t) => {
  for (const route of PUBLIC_ROUTES) {
    await t.test(`allows ${route}`, () => {
      assert.equal(
        previewGateResponse(route, PROD_ENV),
        null,
        `${route} was blocked by the preview gate — that is a public page`,
      );
      assert.equal(isPreviewPath(route), false);
    });
  }

  await t.test("a page whose name merely starts with the same letters is allowed", () => {
    for (const route of ["/previews", "/preview-of-the-shop", "/shop/preview-table"]) {
      assert.equal(previewGateResponse(route, PROD_ENV), null, `${route} was over-blocked`);
    }
  });
});

test("the mock-ups are still viewable locally when explicitly asked for", () => {
  // The work is hidden, not deleted: a developer can still open the alternates.
  const res = previewGateResponse("/preview/editorial", { ENCORE_SHOW_PREVIEWS: "1" });
  assert.equal(res, null);
});

test("proxy.ts is wired to the gate and covers every path", async () => {
  const { readFileSync } = await import("node:fs");
  const proxyPath = join(import.meta.dirname, "..", "..", "proxy.ts");
  assert.ok(existsSync(proxyPath), "proxy.ts is missing — nothing enforces the gate at runtime");
  const src = readFileSync(proxyPath, "utf8");
  assert.match(src, /previewGateResponse/, "proxy.ts does not call the gate");
  assert.match(
    src,
    /matcher/,
    "proxy.ts has no matcher config",
  );
});
