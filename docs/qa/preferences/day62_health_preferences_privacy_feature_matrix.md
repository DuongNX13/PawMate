# Day 62 Health/Preferences/Privacy exact feature matrix

Denominator khóa: `28` behavior cases. Mọi case dưới đây đã chạy.

| ID | Sev | Behavior | Test/evidence | Kết quả |
|---|---|---|---|---|
| D62-P0-01 | P0 | GET notification preferences yêu cầu owner auth | backend preference routes | PASS |
| D62-P0-02 | P0 | PUT notification preferences yêu cầu owner auth | backend preference routes | PASS |
| D62-P0-03 | P0 | GET privacy defaults yêu cầu owner auth | backend preference routes | PASS |
| D62-P0-04 | P0 | PUT privacy defaults yêu cầu owner auth | backend preference routes | PASS |
| D62-P0-05 | P0 | Hai mobile provider fail-closed khi không có token | D62-AUTH-01 | PASS |
| D62-P0-06 | P0 | Tám tổ hợp privacy map không drift | D62-PRIV-01 | PASS |
| D62-P0-07 | P0 | Ẩn số nhà nhưng giữ nhãn khu vực an toàn | Day 61 policy + backend location privacy | PASS |
| D62-P0-08 | P0 | Rescue Comment yêu cầu consent trước phone/media | Day 61 comment consumer | PASS |
| D62-P0-09 | P0 | Adoption Chat yêu cầu consent trước phone/media | Day 61 chat consumer | PASS |
| D62-P0-10 | P0 | Rescue Create chặn media publish tới khi review | Day 61 policy + Day 42/43 | PASS |
| D62-P1-11 | P1 | Notification load/save/reopen authoritative | Day 60 widget test | PASS |
| D62-P1-12 | P1 | Notification save offline giữ draft/last success | Day 60 widget test | PASS |
| D62-P1-13 | P1 | Privacy load/save authoritative | Day 61 widget test | PASS |
| D62-P1-14 | P1 | Privacy save offline giữ local draft | Day 61 widget test | PASS |
| D62-P1-15 | P1 | Notification + privacy sống qua provider restart | D62-PERSIST-01 | PASS |
| D62-P1-16 | P1 | Notification category switches chặn đúng loại | backend preference service | PASS |
| D62-P1-17 | P1 | Quiet-hours chặn đúng mốc 22:00/05:59 | backend preference service | PASS |
| D62-P1-18 | P1 | Quiet-hours mở đúng mốc 06:00 và ngoài cửa sổ | backend preference service | PASS |
| D62-P1-19 | P1 | Stale write trả PREFERENCE_004, không silent overwrite | backend service/repository | PASS |
| D62-P1-20 | P1 | Health emergency mở Vet với 24/7/open/3 km | Day 60 + Vet session | PASS |
| D62-P1-21 | P1 | Profile route sang P2-14/P2-15 đúng registry | router + profile widget | PASS |
| D62-P1-22 | P1 | Account/security ngoài v1 không giả lưu/phá hủy | Day 61 profile widget | PASS |
| D62-P1-23 | P1 | Publish/list/map và privacy consumer tích hợp ổn định | Day 42/43 + Day 45/55 | PASS |
| D62-P2-24 | P2 | P2-13..16 sống ở 320dp/text scale 2.0 | Day 60/61 widget | PASS |
| D62-P2-25 | P2 | P2-13 canonical 390x844 | Day 60 golden | PASS |
| D62-P2-26 | P2 | P2-14 canonical 390x844 | Day 60 golden | PASS |
| D62-P2-27 | P2 | P2-15 canonical 390x844 | Day 61 golden | PASS |
| D62-P2-28 | P2 | P2-16 + affected consumer goldens ổn định | Day 61/45/46/55/UI-v031 goldens | PASS |

Trace:

- `output-evidence/day62/mobile-focused-api-cross.raw.txt`
- `output-evidence/day62/backend-preference-privacy-focused-clean.raw.txt`
- `output-evidence/day62/mobile-cross-module-e2e.raw.txt`
- `output-evidence/day62/mobile-visual-a11y.raw.txt`
