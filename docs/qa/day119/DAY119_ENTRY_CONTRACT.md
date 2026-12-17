# Day119 — Full Responsive detail families

Entry: Day118 PASS, 2850 publication pins và766source inputs/fingerprint4c3d2f25fdd418feba2299248a7903fdaa457b43f9c36a026cc9648fe16c9b17 verified live. Baseline lưu392exactpreimages trước sửa. Scope đúng roadmap: DT-01 Pet Detail, DT-03 My Adoption Requests, DT-04 Rescue Expanded, DT-05 Rescue Selected ở360×800,390×844,430×932; không Day120.

## Intent / IA / visual contract

Chủ nuôi xem/sửa hồ sơ, theo dõi đơn nhận nuôi và duyệt ca cứu hộ mà không mất context. Giữ nguyên source navigation Home/Vet/Health/Rescue/Profile và shield, asset/token/type/radius/style đã nghiệm thu. Tái sử dụng production card/list/map/disclosure/route; không sinh asset hoặc redesign. Không thay public API, data model, business logic, flags, backend, SRS hoặc Figma.

## State và proof matrix

- DT-01: default, tên/giống/microchip dài, scroll cuối, CTA/safe area; loading/not-found/offline giữ coverage owner và reexecute nếu thay source. Route edit/return giữ context.
- DT-03: default/status/listing-expired notice, dynamic nhiều đơn/tên dài, empty/error/disabled theo owner; CTA wrap không bị cắt, điều hướng/back giữ intent.
- DT-04: expand đủ5ca, cuối list và collapse reachable, map vẫn có vùng hiển thị ở vị trí scroll phù hợp; nav khóa sát physical bottom và chỉ một lớp safe inset.
- DT-05: tap marker/select semantics, card cơ bản/Close/Details reachable và không đè nav; detail thật rồi back giữ selection/filter/scroll, context khi detail deleted.

12default golden rows + risk/interaction cases phải có tên và kết quả thực. Dùng production widgets cùng API/clock/map-asset doubles được khai báo; không gọi live backend. Insets FlutterView top24/bottom34, long copy/dynamic list; không blind-scale toàn màn. Native keyboard/TalkBack/GPS/Android/iOS và desktop/tablet ngoài roadmap Day119, không claim từ widget PNG.

## Allowlist / rollback / gate

Chỉ layout của pet_detail_screen.dart, my_adoption_requests_screen.dart, rescue_home_screen.dart hoặc rescue_map_preview.dart nếu có lỗi được tái hiện; test/visual Day119 mới, QA scripts/docs/gate/current ledger/roadmap. Không sửa navigation/assets/backend/lock/router/flags hoặc sealed files Day118. Dùng exact dirty snapshots để đối chiếu, không reset worktree. Mỗi bug fix cần regression RED/GREEN; preserve first failure, bounded correction theo failure class.

PASS khi12rows và risk tests đạt, đủ21/21FRfamilies kết hợp Day118 vẫn qua, original-resolution SELF_CHECK, analyze/full/coverage/build phù hợp, provenance/cleanup và manifest/hash ổn định. Không coi update-goldens hoặc skip là PASS. Không independent-review claim. Chỉ mở Day tiếp theo khi user yêu cầu và Day119 PASS.
