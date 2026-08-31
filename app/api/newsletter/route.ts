import { NextResponse } from "next/server";
import { deliverIntake, intakeConfigured, INTAKE_NOT_CONFIGURED } from "@/lib/intake";
import { screen } from "@/lib/spam";
import { intakeLog } from "@/lib/logSafe";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let body: { email?: string; name?: string; company?: string; elapsedMs?: number };
  try {
    body = (await req.json()) as { email?: string; name?: string; company?: string; elapsedMs?: number };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim().slice(0, 200);
  const email = String(body.email ?? "").trim().slice(0, 200);
  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
  }

  const verdict = screen({ honeypot: body.company, elapsedMs: body.elapsedMs, name, email });
  if (verdict.spam) {
    // The address itself never goes in — only a handle for it. See lib/logSafe.ts.
    console.warn("[newsletter] blocked as spam", intakeLog({ reason: verdict.reason, email }));
    return verdict.silent
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: verdict.message }, { status: 400 });
  }

  // Say so plainly rather than accepting an address we would drop — the previous version
  // of this form told people they were subscribed and discarded the address client-side.
  if (!intakeConfigured()) {
    // The visitor is told plainly, but an unconfigured intake is silent from the operator's
    // side unless it is said out loud here — the 503 alone reads as an ordinary refusal.
    console.error("[newsletter] intake not configured — set APPS_SCRIPT_INTAKE_URL/SECRET");
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const result = await deliverIntake({ type: "newsletter", name, email, source: "/newsletter" });
  if (!result.ok) {
    if (result.reason === INTAKE_NOT_CONFIGURED) {
      // Reachable when the configuration disappears between the check above and the call.
      console.error("[newsletter] intake not configured — set APPS_SCRIPT_INTAKE_URL/SECRET");
      return NextResponse.json({ error: "not_configured" }, { status: 503 });
    }
    console.error("[newsletter] delivery failed", intakeLog({ reason: result.reason }));
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 502 });
  }

  // Same as /api/contact: the row is written, so the signup stands — but a notification
  // that never went out is an operator problem and must not pass silently.
  if (result.notified === false) {
    console.error(
      "[newsletter] signup stored but the operator notification did not send",
      intakeLog({ email, notified: false }),
    );
  }

  console.log("[newsletter] signup delivered", intakeLog({ email, notified: result.notified }));

  return NextResponse.json({ ok: true });
}
