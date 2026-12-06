# Evidence index

The files are grouped by source (`ui/`, `network/`, `api/`, `sql/`). This page maps each
reported issue to the primary evidence so a reviewer can go from a bug ID to the proof.
All captures are from 2026-12-04/05 (IST); the API captures are 2026-12-05 UTC. The public
environments reset, so IDs/counts are as captured.

| ID | Issue | Primary evidence |
|---|---|---|
| BUG-01 | Past check-in accepted | `network/booking-past-dates.json`, `ui/booking-past-dates.png`, `network/ui-api-probes.json` |
| BUG-02 | Reversed dates / negative total | `network/booking-checkout-before-checkin.json`, `ui/reservation-checkout-before-checkin.png`, `ui/reservation-date-cases.json` |
| BUG-03 | Same-day £40 then generic 409 | `network/booking-same-day.json`, `ui/reservation-same-day.png`, `ui/booking-validation-cases.json` |
| BUG-04 | Invalid date / NaN | `network/booking-invalid-date-string.json`, `ui/reservation-invalid-date-string.png`, `ui/reservation-date-cases.json` |
| BUG-05 | Accessibility: alt text and labels | `ui/home-desktop.json` (`images`, `inputs`), `ui/home-desktop.png` |
| BUG-06 | API accepts invalid dates / negative price | `api/_summary.md`, `api/booking-create-past-dates.json`, `api/booking-create-checkout-before.json`, `api/booking-create-same-day.json`, `api/booking-create-invalid-date.json`, `api/booking-create-negative-price.json` |
| BUG-07 | API 500 on missing firstname | `api/booking-create-missing-field.json` |
| BUG-08 | Product API accepts room 9999 | `network/ui-api-probes.json`, `network/home-xhr.json` |
| BUG-09 | Booking 2 captured twice | `sql/A10_duplicate_payments.json`, `sql/A12_payment_total_mismatch.json` |
| BUG-10 | Overlapping confirmed bookings | `sql/A6_overlapping_confirmed_bookings.json`, `sql/Q3_rooms_available_12_to_14_march.json` |
| BUG-11 | Checkout filter contradicts docs | `api/_summary_checkout_filter.json`, `api/checkout-filter-create-EarlyOut.json`, `api/checkout-filter-create-LateOut.json` |
| BUG-12 | Auth failure returns 200 | `api/auth-invalid.json`, `api/auth-missing-fields.json` |
| BUG-13 | Admin unread badge mismatch | `network/message-admin-check.json`, `ui/admin-messages-list.png` |
| TC-011 | Valid booking automation | `automation-run.txt` |
| TC-013 | Past dates automation (expected failure) | `automation-run.txt` |
| TC-014 | Reversed dates automation (expected failure) | `automation-run.txt` |
| TC-015 | Same-day automation (expected failure) | `automation-run.txt` |
| TC-023 | Invalid date automation (expected failure) | `automation-run.txt` |
| TC-032 | Nonexistent room automation (expected failure) | `automation-run.txt` |
| Part 4 | Postman/Newman proof | `api/newman-run.txt` (42 requests, 92 assertions, 0 failures) |
| Part 5 | SQL proof | `sql/_all_results.json`, `sql/Q1..Q4*.json`, `sql/A1..A20*.json` |

## Naming and regeneration

- `[action]-[subject].json` in `network/` and `api/` contains the request, response,
  status and (where relevant) cleanup. `ui/*.json` contains the rendered page text, price
  summary and captured XHR. `sql/*.json` contains columns, rows and row count for one
  query.
- `automation-run.txt` and `api/newman-run.txt` are raw CLI outputs from the final runs.
- Regenerate the API evidence with `newman run api/collection.json -e <local-env>`.
  Regenerate the SQL output by running `sql/queries.sql` in PostgreSQL 17.
- Credentials and tokens in the captures are redacted to `[redacted]`; the exported
  Postman environment is blank and no live token is stored anywhere in the repo.
