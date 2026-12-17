# Day137 — Notifications R9 closure, 02/10/2026

Day137 **PARTIAL / IN_PROGRESS**. Baseline có field/effect proof cụ thể **130/325**, còn **195** cần reconcile/bind. Chưa mở Day113/138/139.

Notifications final R9b: **90/90 recipes PASS**, native runner **0**, **7358 assertions**, 4 DB suites/10 tests PASS, 0 skip. Chạy 99 request ở lượt cuối; first-failure dùng 10, tổng **109/200** trong cùng original 30-minute clock, cloud/model-evaluation0. Envelope đã CLOSED_FROZEN, không reset.

Production notification/reminder handlers, Prisma, PostgreSQL/PostGIS và Redis thật. psql subprocess đọc toàn bộ count/hash cùng raw notifications/reminders trước/sau. Có caller-only collection, empty/unread/pagination, missing/dismissed, owner/outsider, read-all count, read idempotency, due-reminder caller isolation và repeat process zero-effect. Chỉ chứng minh idempotency tuần tự; không claim atomic concurrent worker.

## Failure và correction giữ nguyên

Lượt đầu native1 tại recipe thứ6: harness giả định success envelope có `success:true` trong khi route trả `{data}`; timestamp SQL WITHOUT TIMEZONE được parse nhầm theo Windowslocal. Source route/store/schema và raw response/SQL xác định TEST_DEFECT. Bản r9 nguyên trạng và first-failure giữ lại; r9b sửa một correction cycle, explicit UTC và exact native-envelope check. Replay retained raw failure RED/PARTIAL → GREEN/PASS; 90 cases chạy lại đầy đủ trên producer/oracle mới, không relabel failure cũ.

Final local tests **9 PASS, 0 skip**; scoped current oracle100%lines/96.23%branches, plan và pack validator100%; combined coverage bao gồm legacy counterfactual oracle84.52%lines/94.01%branches. Không đại diện full backend. Focused tsc native0. Full build/lint/dependency audit không chạy lại trong test-only lane.

## Provenance / cleanup

Freeze **319 files**, second hash read PASS. Protected1105 và historical2602 files không đổi; source fingerprint `4736b5b96ea42d81a1962fa3f63080b061298e223f3e6280bdbac48f1809089e` giữ nguyên. Hai lượt đều SQL/Redis0 và6/6ownedcleanup; ports55447/56387 đã đọc lại không còn listener. Không sửa production/schema/flags/mobile/config/lockfile/gate cũ, không gọi cloud/provider. Secret-pattern0 không thay comprehensive PII review.

Raw: `d137-notifications-20261002-r9/` chứa acceptance-validation, canonical-bindings, remaining-queue, envelope-closure, cleanup-provenance, evidence-manifest, freeze-validation và test logs. `d137-local-notifications-20261002-r9b/` chứa90raw response/SQL pairs, DB4 và fixture-cleanup. `d137-local-notifications-20261002-r9/` giữ first-failure/native1.

R7 Preferences70 và R8 Public30 đã đóng trước đó; narrow persistence-validator independent review35controls/native0 đã đóng hai findings, không phải whole-Day signoff.

## Còn thiếu

Full applicable state/field/effect contract và early-security signoff/delta vẫn OPEN. Remaining baseline: AdoptionChat20, Adoption25, Auth35, Pets20, Rescue50, Vets45. Phải reuse proof hợp lệ trước khi chạy phần thiếu. Tiếp theo Pet list/create/local-photo, dùng storage sandbox để không đụng ảnh có sẵn; D138 sanitizer scope vẫn giữ riêng.

Roadmap vẫn D112 → D130–137 → D113–126 → D138–147 → D127–129. D113 chỉ mở sau D137PASS; D138 cần D126 nữa. Rule retrospective: envelope/timestamp assumptions thuộc harness, đã thêm source-derived red/green và negative controls; không thêm rule vĩnh viễn trùng lặp.
