/**
 * Delivering form submissions to the Apps Script intake endpoint.
 *
 * The script lives in scripts/apps-script/Code.gs and is deployed from the Google Sheet it
 * writes to. It appends a row and emails a notification.
 *
 * Unlike the Google Form ids this replaced, the endpoint URL and shared secret ARE
 * credentials — anyone holding both can write rows into the Sheet and trigger mail — so
 * they come from the environment, never source.
 */

export type IntakeKind = "project" | "newsletter";

/**
 * Which business an enquiry belongs to. The Sheet and the script behind it are shared with
 * sfci-website, so every submission says who it is for rather than letting the script guess.
 */
export const SITE_LABEL = "Encore Woodworx";

export type IntakePayload = {
  type: IntakeKind;
  name?: string;
  email: string;
  /** Project inquiries only: the visitor's written message. */
  message?: string;
  /** Project inquiries only: a rendered list of the pieces in their basket. */
  basket?: string;
  /** Which surface it came from, e.g. "/contact" or "/basket". */
  source?: string;
  /**
   * Which business the enquiry is for. Defaults to this site; the Sheet is shared, so the
   * label is what separates a woodworking inquiry from a commercial-property one.
   */
  site?: string;
};

/**
 * `notified` is the outcome of the notification email the intake script sends after it has
 * written the row. `undefined` means the deployed script predates the field and simply did
 * not say — which is not the same as "it failed", and must not be reported as one.
 */
export type IntakeResult =
  | { ok: true; notified?: boolean }
  | { ok: false; reason: string };

/** Missing configuration is reported distinctly so a route can answer 503 rather than 502. */
export const INTAKE_NOT_CONFIGURED = "not_configured";

export function intakeConfigured(): boolean {
  return Boolean(process.env.APPS_SCRIPT_INTAKE_URL && process.env.APPS_SCRIPT_INTAKE_SECRET);
}

export async function deliverIntake(payload: IntakePayload): Promise<IntakeResult> {
  const url = process.env.APPS_SCRIPT_INTAKE_URL;
  const secret = process.env.APPS_SCRIPT_INTAKE_SECRET;
  if (!url || !secret) return { ok: false, reason: INTAKE_NOT_CONFIGURED };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // The site is always stated, never left to the script's default: a deployment of the
      // script that predates the `site` field ignores it and behaves exactly as before.
      body: JSON.stringify({ ...payload, site: payload.site ?? SITE_LABEL, secret }),
      // Apps Script answers with a 302 to script.googleusercontent.com; fetch follows it.
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });

    if (!res.ok) return { ok: false, reason: `intake responded ${res.status}` };

    // The script always returns JSON, and reports its own failures in the body — a 200
    // alone does not mean the row was written.
    const data = (await res.json().catch(() => null)) as
      | { ok?: boolean; error?: string; notified?: boolean }
      | null;
    if (!data?.ok) return { ok: false, reason: data?.error ?? "intake rejected the submission" };

    // The row is written — that is the durable half and the visitor is told the truth. But
    // if the notification email failed, the enquiry is sitting in a Sheet nobody was told
    // about, so the caller is handed that fact rather than a bare success.
    return typeof data.notified === "boolean" ? { ok: true, notified: data.notified } : { ok: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return { ok: false, reason: `request failed: ${message}` };
  }
}

export type BasketEntry = { title?: string; priceLabel?: string };

/** Render the project basket as the plain-text block that lands in the Sheet cell. */
export function renderBasket(basket: BasketEntry[]): string {
  return basket
    .map((b, i) => `${i + 1}. ${(b.title ?? "Untitled").slice(0, 200)} (${b.priceLabel ?? "—"})`)
    .join("\n");
}
