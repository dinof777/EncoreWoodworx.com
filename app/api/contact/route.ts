import { NextResponse } from "next/server";
import { deliverIntake, renderBasket, INTAKE_NOT_CONFIGURED } from "@/lib/intake";
import { screen } from "@/lib/spam";
import { intakeLog } from "@/lib/logSafe";

type BasketEntry = {
  id?: string;
  slug?: string;
  title?: string;
  priceLabel?: string;
};

type Payload = {
  name?: string;
  email?: string;
  message?: string;
  basket?: BasketEntry[];
  /** Anti-spam: hidden field, and how long the form was on screen. See lib/spam.ts. */
  company?: string;
  elapsedMs?: number;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let body: Payload;
  try {
    body = (await req.json()) as Payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim().slice(0, 200);
  const email = String(body.email ?? "").trim().slice(0, 200);
  const message = String(body.message ?? "").trim().slice(0, 5000);
  const basket = Array.isArray(body.basket) ? body.basket.slice(0, 50) : [];

  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
  }

  // A basket OR a written message satisfies the inquiry — empty inquiries are blocked.
  if (basket.length === 0 && (!message || message.length < 5)) {
    return NextResponse.json({ error: "Tell me a little about your project" }, { status: 400 });
  }

  const verdict = screen({ honeypot: body.company, elapsedMs: body.elapsedMs, name, email, message });
  if (verdict.spam) {
    // The address itself never goes in — only a handle for it. See lib/logSafe.ts.
    console.warn("[contact] blocked as spam", intakeLog({ reason: verdict.reason, email }));
    // A silent drop answers ok so the bot has nothing to learn from. A non-silent one is
    // a signal we are less sure about, so tell the human how to get through.
    return verdict.silent
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: verdict.message }, { status: 400 });
  }

  const result = await deliverIntake({
    type: "project",
    name,
    email,
    message,
    basket: renderBasket(basket),
    source: basket.length > 0 ? "/basket" : "/contact",
  });

  if (!result.ok) {
    if (result.reason === INTAKE_NOT_CONFIGURED) {
      console.error("[contact] intake not configured — set APPS_SCRIPT_INTAKE_URL/SECRET");
    }
    // Never report success we did not achieve — the visitor would walk away believing
    // the inquiry was sent. Log enough to diagnose, and tell them to email directly.
    // `result.reason` can be text the Apps Script endpoint chose, so it is redacted
    // rather than trusted — a Google exception can quote the submission that broke it.
    console.error(
      "[contact] delivery failed",
      intakeLog({ reason: result.reason, email, basketCount: basket.length }),
    );
    return NextResponse.json(
      { error: "Something went wrong sending that. Please email dinof777@gmail.com directly." },
      { status: 502 },
    );
  }

  // Written to the Sheet, but the notification email did not go out — so the enquiry is
  // sitting somewhere nobody was told to look. Not a 502: the visitor's message did land,
  // and telling them it failed would be its own lie. It is an operator problem, so it is
  // raised at error level where the hosting log surfaces it.
  if (result.notified === false) {
    console.error(
      "[contact] inquiry stored but the operator notification did not send",
      intakeLog({ email, notified: false, basketCount: basket.length }),
    );
  }

  console.log(
    "[contact] inquiry delivered",
    intakeLog({
      email,
      messageLength: message.length,
      basketCount: basket.length,
      notified: result.notified,
    }),
  );

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ ok: true, hint: "POST { name, email, message }" });
}
