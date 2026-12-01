# Day 19 - P1-07 Home Screen và P1-16 Profile

## Verdict

**PASS**. Day 19 đạt Definition of Done trong roadmap: Home/Profile dùng dữ liệu session, pet và reminder thật từ provider hiện có; thay đổi thú cưng cập nhật shared selected-pet state trước khi điều hướng; các entry chính dùng route canonical; app shell và bottom navigation dùng chung component.

Không còn blocker P0/P1 trong phạm vi build Day 19. Day 20 có thể bắt đầu kiểm thử độc lập P1-05/P1-06/P1-07/P1-16 và impact liên màn.

## Source of truth

| Scope | Source | Evidence |
|---|---|---|
| P1-07 Home Screen | Figma v0.27 native `382:87373`, reference `382:87374` | [Figma exports](../../temp/proof/day19_20260716/figma/) |
| P1-16 Profile | Figma v0.27 native `382:87970`, reference `382:87971` | [Figma exports](../../temp/proof/day19_20260716/figma/) |
| Functional/impact rules | SRS Phase 1 v1.0: `07_Home_Screen`, `16_Profile`, `Impact_Matrix` | [SRS Phase 1](../product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx) |
| Shared contract | Day 17 Pet contract và router/session providers hiện có | [Pet contract](../architecture/pet_profile_data_contract.md) |

Figma chỉ được đọc để đối chiếu; Day 19 không mutate design.

## Implementation completed

- P1-07 lấy tên người dùng từ auth session, pet từ backend/cached provider và lịch gần nhất từ reminder provider; không tạo model hoặc cache song song.
- Pet carousel hiển thị ảnh/trạng thái thật, giữ entry `Thêm` trên Home, và ghi `selectedPetIdProvider` trước khi mở Pet Detail.
- Card nhắc sức khỏe, Rescue, Vet và Adoption dùng route canonical; `NHẬN NUÔI` và `Xem thêm` cùng mở `/adoption`.
- P1-16 hiển thị account/session thật, pet summary từ cùng pet provider và cập nhật selected-pet trước khi mở detail.
- Profile giữ đúng rule không lặp chức năng thêm thú cưng; các entry Settings/Privacy đi tới `/profile/controls` và `/profile/privacy`.
- `/adoption`, `/profile/controls`, `/profile/privacy` hiện là route shell có thông báo đúng ownership. UI/backend hoàn chỉnh của Adoption thuộc Day 48-58; Preferences/Privacy/Profile Controls thuộc Day 59-61, nên Day 19 không giả lập persistence hoặc feature chưa được xây.
- Asset Adoption được lưu thành image asset riêng; không dùng ảnh chụp toàn màn hình làm UI.
- Home và Profile tiếp tục dùng `PawMateBottomNav`; không tạo bản bottom nav riêng theo màn.

## Verification

| Gate | Result | Evidence |
|---|---:|---|
| Home/Profile focused + router/auth guard | 34/34 PASS | [home_profile_focused.log](../../temp/proof/day19_20260716/home_profile_focused.log) |
| Golden regression 390x844 | 2/2 PASS | [golden log](../../temp/proof/day19_20260716/home_profile_golden.log), [golden images](../../mobile/test/visual/goldens/day19/) |
| Compact/large-text proof | Home `320x568` + text `1.3`; Profile `360x800` + text `1.2`, PASS | Focused suite ở trên |
| Full mobile regression | 226 PASS, 1 intentional skip, 0 fail | [flutter_test_coverage.log](../../temp/proof/day19_20260716/flutter_test_coverage.log) |
| Flutter analyze | 0 issue | [flutter_analyze.log](../../temp/proof/day19_20260716/flutter_analyze.log) |
| Mobile line coverage | 5881/7697 = 76.41% | [lcov.info](../../mobile/coverage/lcov.info) |
| Backend regression | 17 suites, 92 tests PASS; build/lint/audit PASS | [backend logs](../../temp/proof/day19_20260716/) |
| Android debug build | PASS, APK 191,014,040 bytes, SHA-256 `22C0DC41C8541340F348C10756C38A54F62736185F515B8DEE0AB362C75F7203` | [build log](../../temp/proof/day19_20260716/flutter_build_apk_debug.log) |

## Defects found and closed during Day 19

- `D19-UI-001`: Profile pet cards tràn dọc 3px tại viewport 360 và text scale 1.2. Đã giữ card 145px theo Figma, giảm phần đệm đáy dư và thêm regression proof.
- `D19-TEST-001`: CTA `Xem thêm` bị bottom navigation che trong thao tác test trực tiếp. Test được sửa để cuộn như hành vi người dùng trước khi tap; route `/adoption` đã được chứng minh.

## Visual QA

- Golden P1-07 và P1-16 được khóa tại `390x844`.
- Các mốc bố cục chính của Home khớp reference: carousel, health reminder, Rescue banner, Vet/Adoption cards và fixed bottom nav.
- Profile giữ hero, pet summary, settings card và fixed bottom nav; trường hợp account không có avatar dùng initials thay vì bịa URL ảnh.
- Không ghi nhận text overflow, CTA/nav overlap hoặc layout exception trong focused/full suite sau fix.
- Không claim pixel-perfect percentage vì fixture runtime dùng dữ liệu động khác reference. Golden là baseline regression của implementation; Figma export là visual source để review định tính.

## Notes and next ownership

- Day 20 sở hữu feature test độc lập và manual/Android journey `Pet List -> Form -> Home -> Profile`; Day 19 không tự nhận sign-off cho E2E đó.
- Ba Knowledge Vault checklist được cấu hình trong global rule hiện không tồn tại tại đường dẫn trên máy. Day 19 bù bằng format, analyze, focused/full regression, coverage, backend build/lint/audit, golden và APK build; đây không phải blocker product.
- Day 20 không thêm feature mới; mọi defect phải trace về SRS/Impact/State và có regression test trước khi đóng.

Machine-readable evidence: [day19_qa.json](../../temp/proof/day19_20260716/day19_qa.json).
