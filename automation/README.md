# Automation (bonus)

Playwright + TypeScript automation for six chosen Part 3 cases and a Restful-booker API
lifecycle. Readable page objects, dynamic test data, real cleanup.

## What is automated

| Test | Case | Expected today |
|---|---|---|
| Valid booking creates, confirms, and is cleaned up | TC-011 | Pass |
| Past check-in dates are rejected | TC-013 | `test.fail()` - known defect BUG-01 |
| Checkout before check-in is rejected | TC-014 | `test.fail()` - known defect BUG-02 |
| Same-day zero-night booking is rejected | TC-015 | `test.fail()` - known defect BUG-03 |
| Invalid date never produces NaN pricing | TC-023 | `test.fail()` - known defect BUG-04 |
| Product API rejects a nonexistent room | TC-032 | `test.fail()` - known defect BUG-08 |
| Chained API lifecycle (auth -> create -> read -> PUT -> PATCH -> DELETE -> gone) | Part 4 | Pass |
| Unauthenticated writes return 403 | Part 4 | Pass |

`test.fail()` keeps the suite green while the defects are open. If a defect is fixed,
Playwright reports "passed unexpectedly", which is the signal to remove the marker.

## Run it

```powershell
npm install
npx playwright install chromium
npm test
```

The suite is serial (`workers: 1`) because both public environments are shared.

All credentials are read from environment variables with the published demo values as
defaults. Override them in your shell or CI:

```powershell
$env:PRODUCT_BASE_URL="https://automationintesting.online"
$env:PRODUCT_ADMIN_USERNAME="admin"
$env:PRODUCT_ADMIN_PASSWORD="password"
$env:API_BASE_URL="https://restful-booker.herokuapp.com"
$env:RB_USERNAME="admin"
$env:RB_PASSWORD="password123"
npm test
```

No secrets are committed.

## Design decisions

- **Page objects** (`automation/pages/`) keep locators out of the tests. Locators are
  role/label/placeholder based; no brittle CSS chains.
- **Dynamic availability** (`automation/utils/availability.ts`) reads `/ui-api/room` and
  `/ui-api/report/room/:id`, then picks a room and a future two-night window that does
  not overlap an existing booking. Fixed dates would flake because the site is shared.
- **Unique data** (`automation/utils/testData.ts`) adds a timestamp/sequence to every
  guest, so a rerun never depends on stale data.
- **Cleanup** runs in `finally`. UI bookings are deleted through the admin session;
  API bookings are deleted with the auth token. The suite leaves the shared data as it
  found it.
- **Known-defect tests** assert the correct behaviour and are marked `test.fail()`. The
  failure itself is the evidence; traces, screenshots and video are captured on
  retry/failure.

## Layout

```
automation/
  pages/        HomePage, ReservationPage, AdminPage, ContactPage
  test-data/    readable boundary catalogue
  tests/        booking.spec.ts, api-integration.spec.ts, api-lifecycle.spec.ts
  utils/        availability discovery + unique test data
```

## Last local run

`npx playwright test --reporter=line` -> **8 passed (40.0s)**, including the five
expected-failure defects. Raw output: `evidence/automation-run.txt`. HTML report is
written to `report/playwright/` (not committed).
