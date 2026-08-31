/**
 * Log fields for the public form endpoints, with the enquirer's personal data taken out.
 *
 * The two intake routes used to log the sender's address on every path — delivered,
 * failed, and blocked-as-spam — so every enquiry put a real customer's email into the
 * hosting provider's log. The standing rule is the opposite: never place personal data
 * in logs, URLs, query strings or error output, and carry only the fields the task needs.
 *
 * What an operator actually needs from these lines is *that* a submission happened,
 * whether it succeeded, and why it failed. None of that requires knowing who sent it.
 * Where two lines have to be tied together — a spam block followed by a complaint, say —
 * `emailRef` gives a stable handle that is not the address.
 *
 * This is a plain module with no `next/*` import, for the same reason `lib/previewGate.ts`
 * is: the policy is then directly testable under `node --test`, and the route handlers
 * stay thin adapters. See `lib/__tests__/logSafe.test.ts`.
 */

import { createHash } from "node:crypto";

/**
 * Keys allowed through into a log line. Anything not named here is dropped.
 *
 * An allowlist rather than a denylist on purpose: adding a field to a log call should
 * fail closed and drop it, never leak it because nobody remembered to ban it.
 */
const SAFE_KEYS = new Set(["messageLength", "basketCount", "source", "status", "notified"]);

/** Longest a free-text `reason` may be before it is cut. */
const REASON_MAX = 160;

/**
 * A short, stable handle for an address — for correlating two log lines about the same
 * submission, nothing more.
 *
 * It is a truncated digest, so it cannot be read back as an address by anyone holding
 * the log. It is deliberately *not* a secret: this repo is public, so the prefix below
 * is domain separation, not a key. Treat it as a fingerprint, not an identifier.
 */
export function emailRef(email: string): string {
  const normalised = String(email ?? "").trim().toLowerCase();
  if (!normalised) return "none";
  return createHash("sha256").update(`encore-intake:${normalised}`).digest("hex").slice(0, 8);
}

/**
 * Make a free-text failure reason safe to log.
 *
 * The subtle leak this closes: a `reason` is not always ours. `deliverIntake` passes
 * through whatever the Apps Script endpoint returned in its error body, and that script
 * answers `String(err)` — a Google exception that can quote the row or the recipient it
 * choked on, i.e. the submission itself. A URL is stripped too, because the intake
 * endpoint's own address is a credential and a malformed one lands in the thrown message.
 */
export function redact(reason: unknown, max: number = REASON_MAX): string {
  const text = typeof reason === "string" ? reason : reason === undefined ? "" : String(reason);
  const cleaned = text
    .replace(/[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']+/g, "[email redacted]")
    .replace(/https?:\/\/\S+/gi, "[url redacted]")
    .trim();
  return cleaned.length > max ? `${cleaned.slice(0, max)}…` : cleaned;
}

export type IntakeLogInput = {
  /** The submitted address. Never logged — only its `emailRef` is. */
  email?: string;
  /** Free text, possibly from the remote endpoint. Redacted before it is logged. */
  reason?: unknown;
  [key: string]: unknown;
};

/**
 * Build the object half of a `console.*` call for the intake routes.
 *
 * The email becomes `ref`, the reason is redacted, and every other key must be on the
 * allowlist above — so `name`, `message` and the raw address cannot reach a log line
 * from here even if a caller passes them.
 */
export function intakeLog(input: IntakeLogInput = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (input.reason !== undefined) out.reason = redact(input.reason);
  if (input.email !== undefined) out.ref = emailRef(String(input.email));
  for (const [key, value] of Object.entries(input)) {
    if (key === "email" || key === "reason") continue;
    if (SAFE_KEYS.has(key)) out[key] = value;
  }
  return out;
}
