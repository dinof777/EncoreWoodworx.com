# Encore Woodworx — Status Board

**Last reconciled:** 2026-08-29

This is the website for **Encore Woodworx**, Dino's one-person custom woodworking shop in Fort
Lauderdale. It is live to the public at <https://www.encorewoodworx.com>. It is a Next.js site
hosted on Vercel, deployed from the `main` branch of the **public** GitHub repo
`dinof777/EncoreWoodworx.com`.

This board is the record of what is in flight and what is waiting on Dino. It is not a
changelog. Every claim below was checked against the real thing at the time stamped above — a
command that ran and printed its result, a file read on disk, or the live website answering a
request. Where something could **not** be checked, the entry says so rather than guessing.

**Read this first: the repo sat quiet from 2026-07-30 until this board went up on 2026-08-29,
and that is not a warning sign here.** Nothing was abandoned half-built. There is no work
sitting on this laptop that does not also exist on GitHub, there are no saved-aside changes,
and the test suite passes. Two fixes have shipped since — the `/preview` design mock-ups are
now blocked from the public, and enquirers' email addresses no longer reach the hosting logs;
both verified live (see Settled). The site is finished and public. What follows is the genuine
list of loose ends.

**One structural fact worth knowing before anything else:** there is no database and no
payment code anywhere in this project. The shop page is a read-only mirror of the public Etsy
storefront feed, and every purchase finishes on Etsy. The only thing this site collects
itself is enquiries from its two forms — so the forms are where nearly all the risk on this
board sits.

---

## Blocked — on Dino

| # | Item | The decision |
|---|---|---|
| 1 | [MAJOR] [since 2026-08-29] **Nobody has ever confirmed that a real enquiry sent from the live site actually arrives.** The two forms — the Contact page form and the project-basket enquiry — hand off to a small Google Apps Script program that writes a row into a Google Sheet and emails Dino. Verified from the public side today: the form's address on the live site is alive and checking its input (asking it for its status returns "ok"; sending it a deliberately malformed email address is correctly rejected). Verified by reading the code (`app/api/contact/route.ts`): if the hand-off is not set up, or fails, the visitor is told plainly to email `dinof777@gmail.com` instead — **it never claims success it did not achieve**, which was the original bug and is now genuinely fixed. What is **UNVERIFIED**: whether the Google side is switched on in production. That is stored as a private production setting, and this board deliberately did not inspect production settings or secrets. The only other way to test it is to fire a real enquiry into Dino's own inbox unprompted, which was not done. | **Send yourself one test enquiry from <https://www.encorewoodworx.com/contact>.** That single act settles it in under a minute. If it arrives, this item closes. If it does not, the choice is (a) re-deploy the Google Apps Script and re-set its two production settings, or (b) move enquiry intake onto a hosted form service and stop maintaining the Google script at all. |
| 2 | [MAJOR] [since 2026-08-29] **The program that receives the enquiries exists only inside Dino's Google account — the copy in this project is a blank template.** Verified by reading `scripts/apps-script/Code.gs`: the shared password in the committed copy is literally the placeholder text `CHANGE_ME_TO_A_LONG_RANDOM_STRING`. That is correct and deliberate — this GitHub repo is **public** (confirmed: it loads for anyone, signed out), so a real password must never sit in it. The consequence is that the working version of that program lives in exactly one place, the Google Apps Script editor, with no backup and no version history anyone here can see. If it is deleted or the account is lost, both forms stop working and the code is gone. | **Two options.** (a) Keep a real, current copy of that program somewhere backed up and private — not in this public repo — with its password stored separately, so it can be re-deployed from scratch. (b) Accept the risk on the grounds that the program is short and could be rewritten. Either is defensible; leaving it undecided means the risk exists without anyone having chosen it. |
| 3 | [MINOR] [since 2026-08-29] **Four of the ten items in the live shop are t-shirts.** Verified from the live site: the shop page lists 10 items, and the site's own machine-readable summary at `/llms.txt` breaks them down as 5 wood pieces, 4 shop tees, 1 other. So a visitor arriving at a site that opens with "One workshop. One pair of hands" finds nearly half the catalogue is apparel. This is not a bug — the shop mirrors whatever is on Etsy, faithfully — it is a question about what the shop should look like. | **Decide whether the t-shirts belong on the woodworking site.** Options: leave it as-is; give apparel its own section instead of mixing it into the main grid; or filter apparel out of the shop page entirely and leave it on Etsy. The code already labels each item as woodworking / apparel / other, so any of the three is a small change once the call is made. |
| 4 | [MINOR] [since 2026-08-29] **The "Shop Tips" section has exactly one article, and it has not grown since it was created.** Verified: one file in `data/posts/`, one article listed on the live site, published 2026-07-27. A section in the main navigation with a single post reads as abandoned to a visitor. | **Either commit to writing more, or take Shop Tips out of the navigation** and let the one article live on as a page people reach from elsewhere. This only needs Dino because only Dino knows whether more articles are coming. |
| 5 | [MINOR] [since 2026-08-29] **The two unfinished design mock-ups are now blocked from the public, but they still exist in the repo — keep them or delete them?** The reachability half of this item has **shipped and is verified live** (see Settled): `/preview`, `/preview/editorial` and `/preview/scandi` all answer **404** to the public. The pages themselves were deliberately **not deleted** — they are alternate visual directions frozen from the design process, and they still open locally with `ENCORE_SHOW_PREVIEWS=1`. The specialist who built the gate flagged that deleting them outright would be cleaner than carrying a permanent gate for pages nobody visits. That is a judgement about what the repo should hold, not a bug, so it stays here. | **Keep them behind the gate, or delete them.** Keeping them costs nothing now that they are unreachable and preserves the alternatives; deleting them removes the gate, the two mock-ups and their test surface in one go. Nobody should "fix" them to match the current design — they exist precisely to record what was *not* chosen. |

---

## In flight — owner named

**Nothing.** No specialist is working in this repo right now, and nothing is part-built.

Verified rather than assumed:

- `git branch -vv --all` shows three branches — `main`, `fix/hide-preview-mockups` and
  `fix/no-pii-in-logs`. **Every one of them is pushed**, and `origin/main` carries `b850207`, the
  logging fix (plus this board update). **There is no local-only work** — nothing on this laptop that is not also on
  GitHub. This is the check that matters after a disk failure, and it comes back clean. (The
  *local* `main` pointer reads "behind 3"; that is a stale local reference, not missing work —
  `origin/main` is ahead of it, not the other way round.)
- `git status --short` shows only untracked scratch files left by earlier sessions
  (`capture.mjs`, two `.png` renders, `.claude-docs/`). Nothing part-built is tracked.
- `git stash list` is empty — no changes were shelved and forgotten.
- There is one working folder and **0** tags.
- Last commit landed **2026-08-29** (`b850207`, the logging fix).

---

## Queued — not started

### Work this repo owes someone else (inbound NEEDs)

**None.** Verified by listing every file in `~/dev/_needs/` and its `DONE/` folder: no NEED is
addressed to `encorewoodworx.com`. This repo owes no other project anything.

### Scheduled jobs

**This repo owns none.** Verified: there is no `vercel.json`, so no scheduled job is configured
on the hosting side, and nothing in the personal-scheduler list refers to this folder. One
Encore-branded job does exist on the machine (`com.dino.encore-social`, a Monday-morning social
reminder) but it runs a script inside the **life-os** project, not this one, so it is that
project's board to carry — recorded here only so nobody hunts for it twice. For the record its
last recorded exit code is **0**, though its log files no longer exist, so "0" may equally mean
"has not run recently"; that ambiguity belongs to life-os to resolve, not here.

### Findings from this reconcile

| # | Item |
|---|---|
| 1 | [MAJOR] [since 2026-08-29] **Almost nothing is covered by automated tests.** The test suite runs and is green — re-run today: **61 tests, 61 passed, 0 failed, 0 skipped** (15 originally; +25 for the preview gate, +21 for the log-redaction fix, both shipped today). So three things are now covered — the spam filter on the forms, route gating, and keeping personal data out of the logs — and the other five pieces of working logic still have no tests at all: reading the Etsy catalogue, reading the Shop Tips articles, choosing which workshop photos to show, delivering an enquiry, and the shop's own facts used by the Google listing markup. The practical consequence is that a future change can quietly break the shop page or the enquiry hand-off and nothing will say so. Owner: **Theo** (TypeScript/JavaScript test engineering). |
| 2 | [MINOR] [since 2026-08-29] **The project's own architecture document is out of date about tests.** `SITE.md` ends with a roadmap saying "Test coverage. There is none today." That was true when written; it is not true now — see finding #1. A document that is wrong in a checkable way teaches readers not to trust the rest of it. Owner: **Wren** (docs). |
| 3 | [MINOR] [since 2026-08-29] **A grammar slip on a page that only machines read.** The live `/llms.txt` — the summary page written for AI crawlers — currently reads "5 handcrafted wood pieces, 4 shop tees, **1 other items**". The counts are computed from the live catalogue, so the number is right; only the plural is wrong. Verified by fetching the live page and by reading `app/llms.txt/route.ts` line 25, where the label is a fixed string with no singular form. |
| 4 | [MINOR] [since 2026-08-29] **This project's safety wall does not cover three of Dino's other projects.** `.claude/settings.local.json` in this folder is the guard that stops a session opened here from accidentally editing a different project — the protection added in August after concurrent sessions damaged each other's work. Verified by comparing it against the actual folder list: it blocks 17 folders but **omits `Golf-monitor`, `Golf_tour_www` and `cre-prospecting-app-video`**, plus two temporary working copies of the CRE marketing site. A session in this folder could therefore still write into those. Owner: **Cal** (infrastructure and agent-config hygiene). |
| 5 | [MINOR] [since 2026-08-29] **This board is invisible to the project's own file rules and had to be forced into version control.** `.gitignore` here hides all documents by default — a deliberate choice, so agent-instruction files never ship in this public repo — and then lets specific ones back in by name (`README.md`, `DESIGN.md`, `SITE.md`). `STATUS.md` is not on that list, so committing it required an explicit override. It is committed and tracked now and will behave normally from here, but the rule file should say so out loud. The fix is one line: add `!STATUS.md` to the allow-list in `.gitignore`. |
| 6 | [MINOR] [since 2026-08-29] **Five leftover starter-kit graphics are still published on the live site.** `public/` still contains `next.svg`, `vercel.svg`, `file.svg`, `globe.svg` and `window.svg` from the original Create-Next-App template. Verified: **zero** references to any of them anywhere in the site's code. They are dead weight served from a public address, and two of them carry another company's logo. Safe to delete. |
| 7 | [MINOR] [since 2026-08-29] **There is still no proper logo file.** `public/logo.png` is a 490 KB photograph-style image with a solid background. This is item 1 on `SITE.md`'s own roadmap, recorded there by whoever built the site: placements on dark backgrounds have to invert it as a workaround, and it turns muddy below about 48 pixels. A vector version would fix both and weigh a fraction as much. Owner: needs a designer — **Ivy** to specify, no one on the roster to draw it; this may be an outside job. |
| 8 | [MINOR] [since 2026-08-29] **Three design-review findings were recorded and never closed.** From `.design/kraft-and-chalk/DESIGN_REVIEW.md` (2026-07-27), re-checked against the code today rather than taken on trust: (a) a set of named sizes for headings and spacing is defined but **unused** — verified, 5 of them have zero uses, so the design document claims a system the pages do not actually follow; (b) the site has **no dark mode** — verified, zero rules for it — which the review says is by design, not a defect, and is recorded only so it is not rediscovered as a bug; (c) the soft focus highlight `--ring-focus` is documented as too faint to serve as a keyboard focus indicator on its own. The review's serious findings — the colour-contrast failures, the tablet layout overflow, the touch targets, the reduced-motion support — were **all fixed and verified** (see Settled). Owner: **Ivy** to decide between wiring the unused sizes in or trimming them out. |
| 9 | [MINOR] [since 2026-08-29] **The 63 workshop photographs carry no descriptions.** Verified in `public/photos/manifest.json`: every one of the 63 entries has an empty description field. On the pages where they are used they sit behind text as a backdrop, and an empty description is the technically correct way to mark a decorative image — so this is not an accessibility failure today. But the field exists, is filled in for nothing, and the homepage's rotating hero is a real photograph of Dino's work being announced to screen-reader users as decoration. Worth a decision the next time photos are touched. |

---

## Settled

Done **and** verified on 2026-08-29. Prune after about a week.

- **The site is live and every public page loads.** Checked one at a time against
  `https://www.encorewoodworx.com`: home, `/services`, `/shop`, `/shop-tips`, `/contact`,
  `/basket`, `/live-blended`, `/llms.txt`, `/robots.txt` and `/sitemap.xml` — **all HTTP 200**.
  (`/preview/editorial` was also 200 when this line was first written; it is deliberately **404**
  now — see the next entry.)
- **Enquirers' personal data no longer reaches the hosting logs — shipped, tested and verified
  live.** Commit `b850207` ("Keep enquirers' email addresses out of the hosting logs") on `main`,
  pushed; `origin/main` sits at that commit. **The finding was bigger than this board recorded
  it: four leak sites, not one** — `app/api/contact/route.ts` at lines 48, 71–75 and 82–86, and
  `app/api/newsletter/route.ts` at line 23. The board had described this as a spam-and-failure
  logging problem; **the worst of the four was the happy path**, where every *successful* enquiry
  logged the sender's address, so in normal operation that was the main leak. One of the four was
  subtler still: a line reading `{ reason, email }` leaks more than the address, because `reason`
  is text the Google endpoint chose and an exception there can quote the whole submission back.
  The fix is a new plain policy module, `lib/logSafe.ts`, which logs a **non-reversible reference**
  in place of the address — an operator can still tie a log line to a submission and correlate two
  lines about the same enquirer, without the address itself being in the log. Verified by test:
  `npm test` — this repo's **Node test runner**, not vitest — exits **0** with **61 passed, 0
  failed, 0 skipped**, up from 40 (21 new tests, `lib/__tests__/logSafe.test.ts`). The guard was
  proved to bite: deliberately breaking the redaction fails **5 of the 61**, so the suite fails
  when an address would reach a log rather than merely passing alongside the fix. `npx tsc
  --noEmit` exits **0**. Verified against the live site **after the deploy landed**, not against
  the build: `/` and `/contact` both return **200** and `/preview/editorial` still returns
  **404**, so the deploy is healthy and did not disturb the preview gate; the changed endpoint
  itself was exercised directly — `GET /api/contact` answers `{"ok":true,...}` and a POST with a
  malformed address is still correctly rejected **400**. No real enquiry was sent, so the
  separate open question of whether enquiries *arrive* (Blocked #1) is untouched by this.
- **The unfinished design mock-ups are no longer reachable by the public — shipped and verified
  live.** Commit `3879595` ("Block the /preview design mock-ups from the public site") on `main`,
  pushed (`origin/main` has since moved on to `b850207` above; `3879595` is an ancestor of it).
  The gate is a plain policy module,
  `lib/previewGate.ts`, with `proxy.ts` as a thin adapter that returns 404 for the `/preview`
  route segment — deliberately **not** `middleware.ts`, which Next 16 renamed and now ignores.
  Verified against the live site **after the deploy landed**, not against the build: `/preview`,
  `/preview/editorial` and `/preview/scandi` all return **404**, while `/` and `/contact` both
  still return **200**, so the gate blocks the mock-ups without over-blocking the real site.
  Verified by test: `npm test` — this repo's **Node test runner**, not vitest (`node
  --experimental-strip-types --test lib/__tests__/*.test.ts`) — exits **0**; the suite was **40
  passed** when the gate shipped and is **61 passed, 0 failed, 0 skipped** now that the logging
  fix has landed on top of it. Running `vitest` here reports a false red; it is not this repo's
  runner. The guard was proved to bite in both directions by the session that shipped it:
  deliberately breaking the gate fails **6** of the gate-era 40, so the tests fail when the
  mock-ups are exposed rather than merely passing alongside the fix. (That mutation was not re-run
  during this reconcile; the green run above was.) The mock-up pages themselves were **not deleted** and still open locally with
  `ENCORE_SHOW_PREVIEWS=1` — whether to delete them is still open, at Blocked #5.
- **The domain consolidation actually works, end to end.** Requesting
  `https://florabrothers.com/services` was followed hop by hop: it forwards to
  `www.florabrothers.com/services`, which forwards to
  `www.encorewoodworx.com/services`, which answers **200** — **the page you asked for, not the
  home page**. The bare `encorewoodworx.com` also forwards to the `www` version. The old brand
  name is retired without losing anyone.
- **The version on the live site is the newest version in the repo.** The most recent commit
  (2026-07-30) removed a dangling "source" link from the one Shop Tips article; that link is
  confirmed absent from the live article. Nothing is stuck on an older deploy.
- **The Etsy catalogue mirror is genuinely working, not just present.** The live shop page
  renders **10 distinct product pages**, and the machine-readable summary at `/llms.txt`
  independently reports the same 10 broken down by type. So the outside service the shop depends
  on is up and being read correctly.
- **`/llms.txt` exists, is live, and computes itself from the same data as the pages** — which is
  Dino's standing rule for it, and is why its catalogue counts cannot silently go stale.
- **The two required project documents both exist and are substantial** — `DESIGN.md` (the
  colours, type and spacing the site uses) and `SITE.md` (the map of every page, data source and
  integration). With `/llms.txt` above, all three of the standing requirements for a shipped
  website are met here. `README.md` is also real, not template boilerplate.
- **Everything that can be run, passes.** Production build exits **0** (30 pages generated); the
  code-quality checker `npm run lint` exits **0** with no complaints; the test suite exits **0**
  with **61 passed**, 0 failed, **0 skipped** (re-run 2026-08-29; it was 15 before the preview
  gate landed and 40 before the logging fix), and the type-checker `npx tsc --noEmit` exits **0**
  (re-run 2026-08-29). The build and lint figures date from the 2026-07-30 state and were not
  re-run in this reconcile.
- **There is nothing left half-written in the code.** A search across every source, style and
  data file for the usual markers developers leave behind — `TODO`, `FIXME`, `XXX`, `HACK` —
  returned **zero** matches.
- **No passwords or keys are in the repo, and this matters more here than usual because the
  GitHub repo is public** (confirmed: it loads signed-out). Verified: no environment file is
  tracked at all, and the one place a password would naturally have been left — the Google
  intake program — carries a visible placeholder instead.
- **The forms no longer lie to visitors.** This was the original defect: the old version told
  people their message was sent when it had been thrown away. Verified in the current code, both
  routes now refuse honestly — the enquiry form returns an error telling the visitor to email
  Dino directly, and the newsletter box says the list is not open. Neither ever reports success
  it did not achieve.
- **The forms are screened for spam, and the screening is the one thing here that is properly
  tested.** 15 tests cover it: real spam blocked, a hidden decoy field, submissions filled in too
  fast to be human, and — the part that matters most — a set of *genuine* enquiries that must not
  be blocked, including terse ones, ones containing a link, Polish and German surnames, and a
  basket-only enquiry with no message. All 15 pass.
- **The Google business listing markup is live on the site**, generated from a single file of
  shop facts so the Services page and the search-engine markup cannot drift apart. Confirmed
  present on the live homepage.
- **The old "five brothers" story is gone from the public site.** Confirmed by fetching the live
  homepage and searching it: **zero** occurrences of "brothers" in any casing.
- **The serious design-review findings were fixed and measured, not just declared fixed.**
  Colour contrast now passes the accessibility standard on buttons and links (measured
  afterwards at 6.98:1 and 4.96:1 against a 4.5:1 requirement); an 11-pixel horizontal overflow
  that put a scrollbar on every page at exactly tablet width was found and fixed; touch targets
  went from 18 failures to 0; and support for visitors who ask their device to reduce motion was
  added — verified today as still present in the stylesheet.
- **The cross-project safety wall is installed here** — a session opened in this folder is
  blocked from editing 17 other project folders. Three folders are missing from that list; that
  gap is Queued #4 above, not a reason to call the wall absent.

---

*Board created 2026-08-29. It is tracked in git despite this project's rule of hiding documents
by default — see Queued #5.*
