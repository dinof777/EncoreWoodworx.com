import test from "node:test";
import assert from "node:assert/strict";
import { deliverIntake, SITE_LABEL } from "../intake.ts";

import { loadCodeGs, post } from "./helpers/appsScript.ts";

const PROJECT_TAB = "Project Inquiries";
const NEWSLETTER_TAB = "Newsletter";

test("apps script intake — site labelling", async (t) => {
  await t.test("a project inquiry carrying a site label is titled with that site", () => {
    const h = loadCodeGs();
    const res = post(h, {
      type: "project",
      name: "Pat",
      email: "pat@example.com",
      message: "Need a 20k sf flex building valued.",
      source: "/contact",
      site: "South Florida Commercial Investments",
    });

    assert.equal(res.ok, true);
    assert.equal(h.mail.length, 1);
    assert.equal(
      h.mail[0].subject,
      "New project inquiry — South Florida Commercial Investments",
      "the notification subject must name the site the enquiry came from",
    );
  });

  await t.test("a newsletter signup carrying a site label is titled with that site", () => {
    const h = loadCodeGs();
    post(h, {
      type: "newsletter",
      name: "Pat",
      email: "pat@example.com",
      source: "/newsletter",
      site: "South Florida Commercial Investments",
    });

    assert.equal(h.mail[0].subject, "Newsletter signup — South Florida Commercial Investments");
  });

  await t.test("the site lands in the Sheet so the two businesses are distinguishable", () => {
    const h = loadCodeGs();
    post(h, {
      type: "project",
      name: "Pat",
      email: "pat@example.com",
      message: "hi",
      basket: "",
      source: "/contact",
      site: "South Florida Commercial Investments",
    });

    assert.equal(h.headers[PROJECT_TAB].at(-1), "Site", "Site is the last column on the tab");
    assert.equal(h.rows[PROJECT_TAB][0].at(-1), "South Florida Commercial Investments");
    assert.equal(
      h.rows[PROJECT_TAB][0].length,
      h.headers[PROJECT_TAB].length,
      "every appended row must be exactly as wide as the header",
    );
  });

  await t.test("newsletter rows carry the site too", () => {
    const h = loadCodeGs();
    post(h, { type: "newsletter", email: "pat@example.com", source: "/newsletter", site: "SFCI" });

    assert.equal(h.headers[NEWSLETTER_TAB].at(-1), "Site");
    assert.equal(h.rows[NEWSLETTER_TAB][0].at(-1), "SFCI");
    assert.equal(h.rows[NEWSLETTER_TAB][0].length, h.headers[NEWSLETTER_TAB].length);
  });
});

test("apps script intake — backwards compatibility when no site is sent", async (t) => {
  await t.test("a project inquiry with no site is titled exactly as it is today", () => {
    const h = loadCodeGs();
    post(h, {
      type: "project",
      name: "Pat",
      email: "pat@example.com",
      message: "Live-edge dining table.",
      basket: "1. Slab (—)",
      source: "/contact",
    });

    assert.equal(h.mail[0].subject, "New project inquiry — Encore Woodworx");
  });

  await t.test("a newsletter signup with no site is titled exactly as it is today", () => {
    const h = loadCodeGs();
    post(h, { type: "newsletter", name: "Pat", email: "pat@example.com", source: "/newsletter" });

    assert.equal(h.mail[0].subject, "Newsletter signup — Encore Woodworx");
  });

  await t.test("the columns that exist today are untouched, in the same order", () => {
    const h = loadCodeGs();
    post(h, {
      type: "project",
      name: "Pat",
      email: "pat@example.com",
      message: "Live-edge dining table.",
      basket: "1. Slab (—)",
      source: "/contact",
    });

    const header = h.headers[PROJECT_TAB];
    assert.deepEqual(header.slice(0, 6), [
      "Received",
      "Name",
      "Email",
      "Message",
      "Pieces in basket",
      "Source",
    ]);

    // Received is a Date; the five text cells after it are what today's script writes.
    assert.deepEqual(h.rows[PROJECT_TAB][0].slice(1, 6), [
      "Pat",
      "pat@example.com",
      "Live-edge dining table.",
      "1. Slab (—)",
      "/contact",
    ]);
    assert.equal(h.rows[PROJECT_TAB][0].at(-1), "Encore Woodworx", "absent site defaults to Encore");
  });

  await t.test("a blank or whitespace-only site falls back to Encore rather than an empty title", () => {
    for (const site of ["", "   ", null]) {
      const h = loadCodeGs();
      post(h, { type: "project", email: "pat@example.com", message: "hi", site });
      assert.equal(h.mail[0].subject, "New project inquiry — Encore Woodworx", `site=${JSON.stringify(site)}`);
    }
  });

  await t.test("the notification body is unchanged for an Encore inquiry", () => {
    const h = loadCodeGs();
    post(h, { type: "project", name: "Pat", email: "pat@example.com", message: "hi", basket: "" });

    assert.equal(
      h.mail[0].body,
      ["Name:  Pat", "Email: pat@example.com", "", "hi", "", "(no basket)"].join("\n"),
    );
  });

  await t.test("a tab created before Site existed gets the heading added, not shifted", () => {
    const OLD = ["Received", "Name", "Email", "Message", "Pieces in basket", "Source"];
    const h = loadCodeGs({ [PROJECT_TAB]: OLD });
    post(h, { type: "project", name: "Pat", email: "pat@example.com", message: "hi" });

    assert.deepEqual(h.headers[PROJECT_TAB], [...OLD, "Site"], "Site is appended on the right");
    assert.equal(h.rows[PROJECT_TAB][0].length, OLD.length + 1);
  });

  await t.test("an unauthorized post is still rejected without writing or mailing", () => {
    const h = loadCodeGs();
    const res = JSON.parse(
      h.doPost({ postData: { contents: JSON.stringify({ secret: "wrong", type: "project" }) } }),
    );

    assert.deepEqual(res, { ok: false, error: "unauthorized" });
    assert.equal(h.mail.length, 0);
    assert.deepEqual(h.rows, {});
  });
});

test("deliverIntake sends this site's label explicitly", async (t) => {
  const ORIGINAL = {
    url: process.env.APPS_SCRIPT_INTAKE_URL,
    secret: process.env.APPS_SCRIPT_INTAKE_SECRET,
    fetch: globalThis.fetch,
  };

  function capture() {
    const sent: Record<string, unknown>[] = [];
    process.env.APPS_SCRIPT_INTAKE_URL = "https://example.invalid/exec";
    process.env.APPS_SCRIPT_INTAKE_SECRET = "test-only-not-a-real-secret";
    globalThis.fetch = (async (_url: string, init: { body: string }) => {
      sent.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({ ok: true }) };
    }) as unknown as typeof fetch;
    return sent;
  }

  t.after(() => {
    if (ORIGINAL.url === undefined) delete process.env.APPS_SCRIPT_INTAKE_URL;
    else process.env.APPS_SCRIPT_INTAKE_URL = ORIGINAL.url;
    if (ORIGINAL.secret === undefined) delete process.env.APPS_SCRIPT_INTAKE_SECRET;
    else process.env.APPS_SCRIPT_INTAKE_SECRET = ORIGINAL.secret;
    globalThis.fetch = ORIGINAL.fetch;
  });

  await t.test("the wire payload always carries a site, never leaving it to the script", async () => {
    const sent = capture();
    const result = await deliverIntake({ type: "project", email: "pat@example.com", source: "/contact" });

    assert.deepEqual(result, { ok: true });
    assert.equal(sent[0].site, "Encore Woodworx");
    assert.equal(SITE_LABEL, "Encore Woodworx");
  });

  await t.test("an explicit site on the payload wins", async () => {
    const sent = capture();
    await deliverIntake({
      type: "newsletter",
      email: "pat@example.com",
      site: "South Florida Commercial Investments",
    });

    assert.equal(sent[0].site, "South Florida Commercial Investments");
  });

  await t.test("end to end: what deliverIntake sends is what the script titles the mail", async () => {
    const sent = capture();
    await deliverIntake({ type: "project", email: "pat@example.com", message: "hi" });

    const { secret: _sent, ...wire } = sent[0];
    const h = loadCodeGs();
    post(h, wire);
    assert.equal(h.mail[0].subject, "New project inquiry — Encore Woodworx");
  });
});
