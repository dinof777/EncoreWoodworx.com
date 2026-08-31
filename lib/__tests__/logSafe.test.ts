import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { emailRef, redact, intakeLog } from "../logSafe.ts";

/** Obviously fake. Never put a real enquirer's address in a test fixture. */
const FAKE_EMAIL = "fake.enquirer@example.invalid";
const FAKE_NAME = "Fakey McFakeface";
const FAKE_MESSAGE = "I would like a walnut table, please.";

const API = join(import.meta.dirname, "..", "..", "app", "api");

/**
 * Every public API route, discovered from the filesystem rather than hardcoded, so a
 * third form added later is covered the day it lands.
 */
function apiRoutes(): { name: string; path: string; source: string }[] {
  return readdirSync(API, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => ({ name: e.name, path: join(API, e.name, "route.ts") }))
    .map((r) => ({ ...r, source: readFileSync(r.path, "utf8") }));
}

/** The text of every `console.*(...)` call in `source`, arguments included. */
function consoleCalls(source: string): string[] {
  const calls: string[] = [];
  const re = /console\.\w+\(/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source))) {
    let depth = 0;
    let i = match.index + match[0].length - 1;
    for (; i < source.length; i++) {
      if (source[i] === "(") depth++;
      else if (source[i] === ")" && --depth === 0) break;
    }
    calls.push(source.slice(match.index, i + 1));
  }
  return calls;
}

/**
 * Identifiers that carry an enquirer's own words. `messageLength` and `basketCount` are
 * counts, not content, and are deliberately not matched here.
 */
const PII_IDENTIFIERS = [/\bemail\b/, /\bname\b/, /\bmessage\b/, /\bphone\b/, /\bbody\b/];

/**
 * Note for whoever this fails on: the whole `console.*(...)` call is scanned, the human
 * message literal included — so "the notification email failed" trips it just as a bare
 * `email` variable would. Reword the message. Loosening this list to only look at the
 * argument object is how the check stops catching the thing it exists to catch.
 */

/**
 * Blank out `intakeLog(...)` and `redact(...)` spans, so what remains is only what a
 * route hands straight to `console.*`. Passing `email` *into* the sanitiser is the
 * point of it; passing it around the sanitiser is the defect.
 */
function unsanitised(call: string): string {
  let out = call;
  for (const fn of ["intakeLog(", "redact("]) {
    let at: number;
    while ((at = out.indexOf(fn)) !== -1) {
      let depth = 0;
      let i = at + fn.length - 1;
      for (; i < out.length; i++) {
        if (out[i] === "(") depth++;
        else if (out[i] === ")" && --depth === 0) break;
      }
      out = `${out.slice(0, at)}SANITISED${out.slice(i + 1)}`;
    }
  }
  return out;
}

test("submitted personal data never reaches a log line", async (t) => {
  await t.test("there are routes to check in the first place", () => {
    assert.ok(apiRoutes().length >= 2, "expected the contact and newsletter routes");
  });

  for (const route of apiRoutes()) {
    const calls = consoleCalls(route.source);

    await t.test(`${route.name}: every console call is free of personal data`, () => {
      for (const call of calls) {
        const bare = unsanitised(call);
        for (const pattern of PII_IDENTIFIERS) {
          assert.ok(
            !pattern.test(bare),
            `app/api/${route.name}/route.ts logs personal data (${pattern}): ${call}`,
          );
        }
      }
    });

    await t.test(`${route.name}: free-text reasons are redacted before logging`, () => {
      // A `reason` can be a string the remote endpoint chose — it is not ours to trust.
      for (const call of calls) {
        if (!/\breason\b/.test(call)) continue;
        assert.match(
          call,
          /intakeLog\(|redact\(/,
          `app/api/${route.name}/route.ts logs a raw reason: ${call}`,
        );
      }
    });
  }
});

test("emailRef is a handle, not the address", async (t) => {
  const ref = emailRef(FAKE_EMAIL);

  await t.test("does not contain the address or any part of it", () => {
    assert.ok(!ref.includes(FAKE_EMAIL));
    assert.ok(!ref.includes("fake.enquirer"));
    assert.ok(!ref.includes("example.invalid"));
    assert.ok(!ref.includes("@"));
  });

  await t.test("is stable, and case- and whitespace-insensitive", () => {
    assert.equal(emailRef(`  ${FAKE_EMAIL.toUpperCase()}  `), ref);
  });

  await t.test("distinguishes two different senders", () => {
    assert.notEqual(emailRef("someone.else@example.invalid"), ref);
  });

  await t.test("has no address to stand in for when there is none", () => {
    assert.equal(emailRef(""), "none");
  });
});

test("redact strips personal data out of a free-text reason", async (t) => {
  await t.test("removes an address the remote endpoint echoed back", () => {
    // Apps Script answers `String(err)`, and a Google exception can quote the row or
    // the recipient it choked on — so the address arrives inside the failure reason.
    const remote = `Exception: Invalid email: ${FAKE_EMAIL} (line 118, file "Code.gs")`;
    const safe = redact(remote);
    assert.ok(!safe.includes(FAKE_EMAIL), safe);
    assert.ok(!safe.includes("fake.enquirer"), safe);
    assert.match(safe, /\[email redacted\]/);
    assert.match(safe, /line 118/, "the diagnostic part must survive");
  });

  await t.test("removes a URL, because the intake endpoint's address is a credential", () => {
    const safe = redact("request failed: Failed to parse URL from https://script.google.com/a/s/exec");
    assert.ok(!safe.includes("script.google.com"), safe);
    assert.match(safe, /\[url redacted\]/);
  });

  await t.test("caps the length so a whole payload cannot be pasted into a log", () => {
    assert.ok(redact("x".repeat(5000)).length <= 161);
  });

  await t.test("leaves an ordinary reason alone", () => {
    assert.equal(redact("intake responded 500"), "intake responded 500");
  });
});

test("intakeLog carries counts, not content", async (t) => {
  const fields = intakeLog({
    email: FAKE_EMAIL,
    name: FAKE_NAME,
    message: FAKE_MESSAGE,
    reason: `delivery refused for ${FAKE_EMAIL}`,
    messageLength: FAKE_MESSAGE.length,
    basketCount: 2,
  });
  const serialised = JSON.stringify(fields);

  await t.test("emits nothing an enquirer typed", () => {
    for (const secret of [FAKE_EMAIL, FAKE_NAME, FAKE_MESSAGE, "fake.enquirer"]) {
      assert.ok(!serialised.includes(secret), `${secret} reached the log line: ${serialised}`);
    }
  });

  await t.test("keeps what an operator needs", () => {
    assert.equal(fields.ref, emailRef(FAKE_EMAIL));
    assert.equal(fields.messageLength, FAKE_MESSAGE.length);
    assert.equal(fields.basketCount, 2);
    assert.match(String(fields.reason), /delivery refused for \[email redacted\]/);
  });

  await t.test("drops a field nobody allowlisted, rather than passing it through", () => {
    const rogue = intakeLog({ phone: "+1 555 0100", ipAddress: "203.0.113.7" });
    assert.deepEqual(rogue, {});
  });

  await t.test("is empty when given nothing", () => {
    assert.deepEqual(intakeLog(), {});
  });
});
