import test from "node:test";
import assert from "node:assert/strict";
import { loadCodeGs, post } from "./helpers/appsScript.ts";
import { deliverIntake } from "../intake.ts";
import { intakeLog } from "../logSafe.ts";

/**
 * The notification email is the half of intake that can fail on its own.
 *
 * The row is written first and is the durable record, so a failed notification must not
 * fail the visitor's request — telling someone to email directly when their enquiry did
 * land would be its own lie. But it was previously *swallowed*: the script caught the
 * exception, answered `ok: true`, and nobody ever learned that the enquiry was sitting in
 * a Sheet no one had been told to look at. This suite pins the behaviour that replaced it —
 * still ok, still logged, and the outcome carried back to the caller.
 */

/** Obviously fake. Never put a real enquirer's address in a test fixture. */
const FAKE_EMAIL = "fake.enquirer@example.invalid";
const PROJECT_TAB = "Project Inquiries";

test("a notification that fails is reported, not swallowed", async (t) => {
  await t.test("a delivery whose notification went out says so", () => {
    const h = loadCodeGs();
    const res = post(h, { type: "project", name: "Pat", email: FAKE_EMAIL, message: "Walnut table." });

    assert.equal(res.ok, true);
    assert.equal(res.notified, true, "a sent notification must be reported as sent");
    assert.equal(h.mail.length, 1);
  });

  await t.test("the row is still written when the mail service throws", () => {
    const h = loadCodeGs({ mailFails: new Error("Service invoked too many times for one day: email") });
    post(h, { type: "project", name: "Pat", email: FAKE_EMAIL, message: "Walnut table." });

    assert.equal(h.rows[PROJECT_TAB]?.length, 1, "the enquiry must survive a failed notification");
    assert.equal(h.mail.length, 0);
  });

  await t.test("the response says the notification failed rather than reporting a clean success", () => {
    const h = loadCodeGs({ mailFails: new Error("Service invoked too many times for one day: email") });
    const res = post(h, { type: "project", name: "Pat", email: FAKE_EMAIL, message: "Walnut table." });

    assert.equal(res.ok, true, "the row was written, so the visitor is told the truth");
    assert.equal(res.notified, false, "the failure must reach the caller — this is the swallow");
  });

  await t.test("a newsletter signup reports its notification outcome too", () => {
    const ok = loadCodeGs();
    assert.equal(post(ok, { type: "newsletter", email: FAKE_EMAIL }).notified, true);

    const bad = loadCodeGs({ mailFails: new Error("mail down") });
    assert.equal(post(bad, { type: "newsletter", email: FAKE_EMAIL }).notified, false);
  });
});

test("nothing the script logs or returns carries the enquirer's data", async (t) => {
  await t.test("an exception quoting the address is redacted before it is logged", () => {
    const h = loadCodeGs({ mailFails: new Error(`Invalid email address: ${FAKE_EMAIL}`) });
    post(h, { type: "project", name: "Pat", email: FAKE_EMAIL, message: "Walnut table." });

    assert.equal(h.logs.length, 1, "the failure is still logged — silencing it is not the fix");
    assert.ok(!h.logs[0].includes(FAKE_EMAIL), `address reached the log: ${h.logs[0]}`);
    assert.ok(h.logs[0].includes("[email redacted]"), h.logs[0]);
  });

  await t.test("an exception quoting the intake URL is redacted too", () => {
    // The /exec URL plus the shared secret is a credential; a malformed one lands in the
    // thrown message.
    const h = loadCodeGs({ mailFails: new Error("failed: https://script.google.com/a/macros/exec?x=1") });
    post(h, { type: "project", email: FAKE_EMAIL, message: "hi" });

    assert.ok(!h.logs[0].includes("script.google.com"), h.logs[0]);
    assert.ok(h.logs[0].includes("[url redacted]"), h.logs[0]);
  });

  await t.test("a thrown error returned to the caller is redacted at source", () => {
    // SpreadsheetApp failing takes the whole request down the catch, and that error string
    // is what the calling site logs.
    const h = loadCodeGs();
    const res = JSON.parse(
      h.doPost({ postData: { contents: `{"secret":"${h.secret}","type":"project",` } }),
    );
    assert.equal(res.ok, false);
    assert.ok(!/@[^\s]+\.[a-z]/i.test(String(res.error)), `error carried an address: ${res.error}`);
  });

  await t.test("the log sanitiser lets the outcome through and still drops the address", () => {
    const line = intakeLog({ email: FAKE_EMAIL, notified: false, basketCount: 2 });

    assert.equal(line.notified, false, "an operator has to be able to see this in the log");
    assert.equal(line.basketCount, 2);
    assert.equal(line.email, undefined);
    assert.ok(!JSON.stringify(line).includes(FAKE_EMAIL));
  });
});

test("deliverIntake carries the notification outcome to the routes", async (t) => {
  const ORIGINAL = {
    url: process.env.APPS_SCRIPT_INTAKE_URL,
    secret: process.env.APPS_SCRIPT_INTAKE_SECRET,
    fetch: globalThis.fetch,
  };

  function answering(payload: Record<string, unknown>) {
    process.env.APPS_SCRIPT_INTAKE_URL = "https://example.invalid/exec";
    process.env.APPS_SCRIPT_INTAKE_SECRET = "test-only-not-a-real-secret";
    globalThis.fetch = (async () => ({ ok: true, json: async () => payload })) as unknown as typeof fetch;
  }

  t.after(() => {
    if (ORIGINAL.url === undefined) delete process.env.APPS_SCRIPT_INTAKE_URL;
    else process.env.APPS_SCRIPT_INTAKE_URL = ORIGINAL.url;
    if (ORIGINAL.secret === undefined) delete process.env.APPS_SCRIPT_INTAKE_SECRET;
    else process.env.APPS_SCRIPT_INTAKE_SECRET = ORIGINAL.secret;
    globalThis.fetch = ORIGINAL.fetch;
  });

  await t.test("a failed notification reaches the route as notified: false", async () => {
    answering({ ok: true, notified: false });
    const result = await deliverIntake({ type: "project", email: FAKE_EMAIL });

    assert.deepEqual(result, { ok: true, notified: false });
  });

  await t.test("a script deployed before the field says nothing, which is not a failure", async () => {
    // The two can be redeployed in either order. An older deployment omits `notified`, and
    // reading that silence as `false` would raise an alarm on every single enquiry.
    answering({ ok: true });
    const result = await deliverIntake({ type: "project", email: FAKE_EMAIL });

    assert.deepEqual(result, { ok: true });
    assert.equal("notified" in result, false, "absent must stay absent, never become false");
  });
});
