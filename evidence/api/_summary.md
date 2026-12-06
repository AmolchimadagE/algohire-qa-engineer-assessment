| Request | Status | Time (ms) | Body (truncated) |
|---|---|---|---|
| auth-valid | 200 | 2115 | {"token":"[redacted]"} |
| auth-invalid | 200 | 896 | {"reason":"Bad credentials"} |
| auth-missing-fields | 200 | 296 | {"reason":"Bad credentials"} |
| booking-create-valid | 200 | 303 | {"bookingid":4608,"booking":{"firstname":"QAProbe","lastname":"Assessment","totalprice":240,"depositpaid":true,"bookingd |
| booking-get-valid | 200 | 308 | {"firstname":"QAProbe","lastname":"Assessment","totalprice":240,"depositpaid":true,"bookingdates":{"checkin":"2026-12-20 |
| booking-get-missing | 404 | 301 | Not Found |
| booking-get-nonnumeric | 404 | 304 | Not Found |
| booking-update-noauth | 403 | 210 | Forbidden |
| booking-patch-noauth | 403 | 216 | Forbidden |
| booking-delete-noauth | 403 | 212 | Forbidden |
| booking-update-token | 200 | 273 | {"firstname":"QAProbe","lastname":"TokenUpdate","totalprice":240,"depositpaid":true,"bookingdates":{"checkin":"2026-12-2 |
| booking-patch-token | 200 | 299 | {"firstname":"QAProbe","lastname":"TokenUpdate","totalprice":240,"depositpaid":true,"bookingdates":{"checkin":"2026-12-2 |
| booking-update-basic | 200 | 304 | {"firstname":"QAProbe","lastname":"BasicUpdate","totalprice":240,"depositpaid":true,"bookingdates":{"checkin":"2026-12-2 |
| booking-filter-firstname | 200 | 304 | [{"bookingid":4608}] |
| booking-filter-unknown | 200 | 284 | [] |
| booking-create-past-dates | 200 | 211 | {"bookingid":4636,"booking":{"firstname":"QAProbePast","lastname":"Assessment","totalprice":240,"depositpaid":true,"book |
| booking-create-checkout-before | 200 | 314 | {"bookingid":4637,"booking":{"firstname":"QAProbeReverse","lastname":"Assessment","totalprice":240,"depositpaid":true,"b |
| booking-create-same-day | 200 | 310 | {"bookingid":4641,"booking":{"firstname":"QAProbeSameDay","lastname":"Assessment","totalprice":240,"depositpaid":true,"b |
| booking-create-invalid-date | 200 | 299 | {"bookingid":4644,"booking":{"firstname":"QAProbeBadDate","lastname":"Assessment","totalprice":240,"depositpaid":true,"b |
| booking-create-negative-price | 200 | 301 | {"bookingid":4647,"booking":{"firstname":"QAProbeNegPrice","lastname":"Assessment","totalprice":-500,"depositpaid":true, |
| booking-create-missing-field | 500 | 305 | Internal Server Error |
| booking-create-xml | 200 | 303 | <?xml version='1.0'?> <created-booking> <bookingid>4651</bookingid> <booking> <firstname>QAProbeXml</firstname> <lastnam |
| booking-get-xml | 200 | 303 | <?xml version='1.0'?> <booking> <firstname>Mark</firstname> <lastname>Smith</lastname> <totalprice>137</totalprice> <dep |
| booking-wrong-endpoint | 404 | 306 | Not Found |
| booking-method-not-allowed | 404 | 297 | Not Found |
| booking-delete-token | 201 | 286 | Created |
| booking-get-after-delete | 404 | 224 | Not Found |
| cleanup-booking-create-past-dates | 201 | 209 | Created |
| cleanup-booking-create-checkout-before | 201 | 291 | Created |
| cleanup-booking-create-same-day | 201 | 306 | Created |
| cleanup-booking-create-invalid-date | 201 | 305 | Created |
| cleanup-booking-create-negative-price | 201 | 303 | Created |