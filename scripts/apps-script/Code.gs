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

    var notified;
    if (type === 'newsletter') {
      sheet.appendRow([now, str(body.name), str(body.email), str(body.source), site]);
      notified = notify(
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
      notified = notify(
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

    // `notified` travels back so the calling site can log a notification that never went
    // out. The row is the durable record and it is written, so this stays ok:true — but a
    // caller that knows about the field can say loudly that the email half failed.
    return json({ ok: true, notified: notified });
  } catch (err) {
    // Surface the failure to the caller so the site never claims a delivery it did not make.
    // Redacted: a Google exception can quote the submission that broke it, and that error
    // string ends up in the calling site's hosting log.
    return json({ ok: false, error: safeError(err) });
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

/**
 * Email the notification. Returns true if it went out, false if it did not.
 *
 * A failed notification must not fail the request — the row is already written, and
 * telling the visitor to email directly would be a lie when their enquiry did land. But
 * it must not be swallowed either: the return value goes back in the response so the
 * calling site logs it, and the log line here carries no part of the submission.
 */
function notify(subject, body) {
  try {
    MailApp.sendEmail(NOTIFY_EMAIL, subject, body);
    return true;
  } catch (err) {
    console.error('notify failed: ' + safeError(err));
    return false;
  }
}

/**
 * An exception message with the personal data taken out.
 *
 * `String(err)` from MailApp or SpreadsheetApp routinely quotes the value it choked on —
 * which here is the enquirer's own address or their message. Strip addresses and URLs and
 * cap the length, so neither this script's log nor the calling site's can carry them.
 */
function safeError(err) {
  return str(err)
    .replace(/[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']+/g, '[email redacted]')
    .replace(/https?:\/\/\S+/gi, '[url redacted]')
    .slice(0, 160);
}

function str(v) {
  return v == null ? '' : String(v);
}

function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
