# Algohire QA Engineer assessment

Submission for the Algohire QA Engineer take-home. Everything below was produced from
my own testing on the public practice environments; no real customer data was used.

## Quick index

| Deliverable | Location |
|---|---|
| Written report (Parts 1, 2, 4, 6, 7) | [`report/report.pdf`](report/report.pdf) |
| Test case design (Part 3, 35 cases) | [`test-cases/test-cases.csv`](test-cases/test-cases.csv) |
| API collection (Part 4, 42 requests) | [`api/collection.json`](api/collection.json) |
| API environment (secrets blanked) | [`api/environment.json`](api/environment.json) |
| SQL verification (Part 5) | [`sql/queries.sql`](sql/queries.sql) |
| Evidence (screenshots, requests, query output) | [`evidence/`](evidence/), index in [`evidence/README.md`](evidence/README.md) |
| Automation + its README (bonus) | [`automation/`](automation/), [`automation/README.md`](automation/README.md) |
| Walkthrough video (<= 3 min) | _TODO: add Loom/Google Drive link with view access_ |

## Scope

**Tested**
- Public B&B site: home, availability search, reservation/booking, contact form,
  responsive layout, accessibility basics, browser network calls.
- Admin area: login, bookings, messages list/detail/mark-read/delete, public-to-admin
  state (a booking creates an admin message).
- Restful-booker API: auth, reads, filters, create/read/update/patch/delete, XML and
  URL-encoded bodies, negative/edge data, documentation mismatches, UI/API comparison.
- Supplied PostgreSQL fixture: the four required queries, 20 data-audit queries, and
  two data-to-API reproductions.

**Not tested / consciously skipped**
- Payments, refunds and emails: the practice product has no real payment or email flow.
- Load, penetration and fuzzing: out of scope and disallowed on shared environments.
- Full room/branding CRUD in admin: time-boxed; messages and bookings gave the stronger
  public/admin interaction evidence.
- Cross-browser matrix: Chromium only, plus a 375px mobile viewport. A Firefox/WebKit
  pass is listed as a release follow-up.

## Environment tested

| Item | Value |
|---|---|
| Product | https://automationintesting.online (Shady Meadows B&B) |
| API | https://restful-booker.herokuapp.com |
| SQL | PostgreSQL fixture from the brief; executed on PostgreSQL 17 via PGlite |
| OS / device | Windows 11 Home 10.0.26300, desktop, 1440x900 and 375x812 viewports |
| Browser | Playwright 1.65.2 / Chromium 159.0.8154.6 |
| Date / time | 2026-12-04 to 2026-12-05, IST (UTC+05:30) |
| Demo credentials | Product `admin` / `password`; API `admin` / `password123` |

## Reproduce

```powershell
# UI + integration automation (8 tests, serial)
npm install
npx playwright install chromium
npm test

# API collection (42 requests, 92 assertions)
npm install -g newman
# Copy api/environment.json, fill rbPassword=password123 and productPassword=password,
# then run:
newman run api/collection.json -e <local-env-with-passwords>.json

# SQL
# Open sql/queries.sql in dbfiddle.uk / db-fiddle.com (PostgreSQL) and run top to bottom.
```

The committed `api/environment.json` has blank passwords and no live tokens. The
Postman login requests capture fresh tokens at run time.

## AI tools

Used opencode (AI coding assistant) to help scaffold the Postman collection, Playwright
page objects, SQL formatting and report draft. I directed the probes and reviewed every
finding; the raw request/response and query output is in `evidence/` so each claim can be
checked. I re-ran the collection (42 requests, 92 assertions, 0 failures) and the SQL
fixture. No finding, status or output is included without evidence.

## Walkthrough video

_TODO: add the Loom/Google Drive link here and in the submission form (view access)._

Recording outline (3 minutes):
- 0:00 - Scope and approach: three sessions, risk-first; UI, API and SQL on the same fixture.
- 0:30 - The five top risks, then the two non-obvious findings: orphan room 9999 and the
  admin badge mismatch.
- 1:15 - Demo: past-date booking, negative total, `test.fail()` suite and the 42-request
  Newman run.
- 2:00 - What I am most proud of: evidence-backed bug reports and the shared-data strategy.
- 2:25 - Trade-offs: Chromium only, four cases left for automation, no payment/email flow.
- 2:45 - What I would improve next: atomic availability check, idempotent payments, contract
  tests, and a clean release gate.
