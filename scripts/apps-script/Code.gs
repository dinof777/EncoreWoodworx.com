/**
 * Shared form intake — Encore Woodworx and South Florida Commercial Investments.
 *
 * Receives project inquiries and newsletter signups, writes each to a tab in this
 * spreadsheet, and emails a notification.
 *
 * ── MORE THAN ONE SITE POSTS HERE ────────────────────────────────────────────────────
 * Both businesses share this script, this Sheet and this notification mailbox, so every
 * submission may carry an optional `site` field — a short human label such as
 * "Encore Woodworx" or "South Florida Commercial Investments". It titles the notification
 * and is written to a "Site" column so the two are distinguishable in the Sheet.
 *
 * `site` is optional on purpose: a caller that does not send one is treated as
 * DEFAULT_SITE below, which is exactly how this script behaved before the field existed.
 * That is what lets the sites be updated and this script re-deployed in any order.
 *
 * Why this rather than posting to a Google Form: Google rejects programmatic POSTs to a
 * form's /formResponse endpoint (verified against two separate published forms, with a
 * byte-identical browser replay — every attempt returned 400). Apps Script web apps are
 * a supported POST target, so this cannot break the same way.
 *
 * ── SETUP ────────────────────────────────────────────────────────────────────────────
 * 1. Create a Google Sheet. Name it something like "Encore Woodworx — Intake".
 * 2. In that Sheet: Extensions → Apps Script. Delete the placeholder, paste this file.
 * 3. Set SHARED_SECRET below to a long random string. Keep it — the site needs it too.
 * 4. Set NOTIFY_EMAIL to wherever notifications should land.
 * 5. Deploy → New deployment → type "Web app".
 *      Execute as:      Me
 *      Who has access:  Anyone            <-- required; "Anyone with Google account" will not work
 * 6. Authorise when prompted (it wants Sheets + Gmail on your behalf).
 * 7. Copy the /exec URL. The site needs that plus the secret:
 *      APPS_SCRIPT_INTAKE_URL=<the /exec url>
 *      APPS_SCRIPT_INTAKE_SECRET=<the same secret>
 *
 * Re-deploying after an edit: Deploy → Manage deployments → edit → New version. Reusing
 * the deployment keeps the URL stable; "New deployment" mints a different one.
 */

const SHARED_SECRET = 'CHANGE_ME_TO_A_LONG_RANDOM_STRING';
const NOTIFY_EMAIL = 'dinof777@gmail.com';

/** Used when a submission carries no `site` — i.e. the only site there used to be. */
const DEFAULT_SITE = 'Encore Woodworx';

/**
 * 'Site' is the LAST column on each tab. It has to be: rows already written sit under
 * columns A onward, and inserting a column anywhere earlier would shift every historical
 * row out from under its own header.
 */
const TABS = {
  project: {
    name: 'Project Inquiries',
    headers: ['Received', 'Name', 'Email', 'Message', 'Pieces in basket', 'Source', 'Site'],
  },
  newsletter: {
    name: 'Newsletter',
    headers: ['Received', 'Name', 'Email', 'Source', 'Site'],
  },
};

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, error: 'empty request' });
    }

    const body = JSON.parse(e.postData.contents);

    if (body.secret !== SHARED_SECRET) {
      return json({ ok: false, error: 'unauthorized' });
    }

    const type = body.type === 'newsletter' ? 'newsletter' : 'project';
    const now = new Date();
    const site = siteLabel(body.site);
    const sheet = tabFor(type);

    if (type === 'newsletter') {
      sheet.appendRow([now, str(body.name), str(body.email), str(body.source), site]);
      notify(
        subjectFor(type, site),
        ['Name:  ' + str(body.name), 'Email: ' + str(body.email)].join('\n')
      );
    } else {
      sheet.appendRow([
        now,
        str(body.name),
        str(body.email),
        str(body.message),
        str(body.basket),
        str(body.source),
        site,
      ]);
      notify(
        subjectFor(type, site),
        [
          'Name:  ' + str(body.name),
          'Email: ' + str(body.email),
          '',
          str(body.message) || '(no message)',
          '',
          str(body.basket) ? 'Pieces in their basket:\n' + str(body.basket) : '(no basket)',
        ].join('\n')
      );
    }

    return json({ ok: true });
  } catch (err) {
    // Surface the failure to the caller so the site never claims a delivery it did not make.
    return json({ ok: false, error: String(err) });
  }
}

/** A GET is only ever a health check — never let it write anything. */
function doGet() {
  return json({ ok: true, service: 'encore-woodworx-intake' });
}

/**
 * A short human label for the business a submission belongs to. Empty, missing, or
 * whitespace-only falls back to DEFAULT_SITE, so an older caller that knows nothing about
 * this field is labelled exactly as it was before the field existed.
 */
function siteLabel(v) {
  const s = str(v).trim();
  return s ? s.slice(0, 80) : DEFAULT_SITE;
}

function subjectFor(type, site) {
  const lead = type === 'newsletter' ? 'Newsletter signup — ' : 'New project inquiry — ';
  return lead + site;
}

function tabFor(type) {
  const spec = TABS[type];
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName(spec.name);
  if (!sheet) {
    sheet = ss.insertSheet(spec.name);
    sheet.appendRow(spec.headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, spec.headers.length).setFontWeight('bold');
  } else {
    labelNewColumns(sheet, spec.headers);
  }
  return sheet;
}

/**
 * A tab created before 'Site' existed has a header row one column short, and rows would
 * start arriving under a blank heading. Fill in whatever the header is missing on the
 * right — additive only, so nothing already in the sheet moves.
 */
function labelNewColumns(sheet, headers) {
  const width = sheet.getLastColumn();
  if (width >= headers.length) return;
  const missing = headers.slice(width);
  sheet
    .getRange(1, width + 1, 1, missing.length)
    .setValues([missing])
    .setFontWeight('bold');
}

function notify(subject, body) {
  try {
    MailApp.sendEmail(NOTIFY_EMAIL, subject, body);
  } catch (err) {
    // The row is already written, which is the durable part. A failed notification
    // must not fail the request.
    console.error('notify failed: ' + err);
  }
}

function str(v) {
  return v == null ? '' : String(v);
}

function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
