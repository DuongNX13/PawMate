# Day 54 — Adoption UI Test Matrix

## Denominator

| Nhóm            | Case bắt buộc                                                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Domain/parser   | required/optional DTO; malformed envelope/media/pageInfo; unavailable detail; missing media/distance/description                                                                                       |
| API             | list query; paired location; opaque cursor; no-store; detail UI route khác API route; skip/like body; stable idempotency key; typed 401/404/409/offline                                                |
| Deck provider   | initial/loading/ready/empty/exhausted/error; stale generation; filter reset cursor; pagination dedupe; pending skip; undo trước POST; expiry POST; failure restore; like success/failure/double action |
| P2-09 widget    | swipe left/right; three accessible buttons; filter/location states; retry; undo; long copy; no overflow                                                                                                |
| P2-10 widget    | load/deep-link; media fallback; status/permission variants; verified only from badge; local save wording; native share handler; fixed CTA safe area; Day 55 handoff                                    |
| Router          | `/adoption`; `/adoption/:listingId`; request placeholder; auth returnTo; Home branch preservation                                                                                                      |
| Visual          | P2-09 default 390x844; P2-10 available 390x844; deterministic media/location/data/font/animation                                                                                                       |
| Responsive/a11y | width 360/390/412/430; text scale 1.0/1.3/2.0; 48dp targets; semantic gesture alternatives; reduced motion; no Flutter overflow                                                                        |

## PASS contract

- Focused domain/data/provider/widget/router/golden tests exit `0`.
- Gesture decision chỉ phát một network write; retry cùng payload dùng lại key.
- Undo không có server write; skip failure khôi phục đúng card/vị trí.
- Right/heart chỉ navigate profile sau `like` success; info không ghi decision.
- Listing unavailable/owner không có enabled request CTA.
- Không có shelter/favorite persistence claim vượt contract.
- `flutter analyze`, full mobile regression và Android debug build exit `0`.
- Changed Adoption module line coverage tối thiểu 90%; global mobile coverage
  không regress dưới baseline quan sát tại entry.
- Day 53 contract-stability guard vẫn 15 hash, 7 endpoint, 4 route PASS.
- Protected verifier chỉ nhận exact approved Day 54 owner delta; không rebaseline.

## FAIL / stop conditions

- Backend/schema/frozen contract bị đổi.
- Enabled CTA thiếu handler hoặc route target.
- Golden/viewport có overflow, fixed CTA che content hoặc touch target <48dp.
- Share chỉ copy clipboard nhưng được claim là native.
- Evidence không deterministic hoặc manifest/hash không validate sau quiescence.

## Kết quả thực thi 2026-07-28

| Gate                      | Kết quả                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------- |
| Focused Adoption + golden | `88/88 PASS`                                                                       |
| Golden 390x844            | `2/2 PASS`, đã kiểm tra trực quan                                                  |
| Full mobile               | `585 PASS`, `1 intentional skip`, `0 fail`                                         |
| Coverage Adoption         | `1058/1092 = 96.89%`                                                               |
| Coverage toàn mobile      | `10707/12949 = 82.69%`                                                             |
| Flutter analyze           | `PASS`, `0 issue`                                                                  |
| Router focused            | `71/71 PASS`                                                                       |
| Day 53 contract stability | `15 hash`, `7 API`, `7 route-data`, `4 mobile route` PASS                          |
| Android debug APK         | `PASS`, SHA-256 `8A33C18F632B9DB65DCEC1E1FCE429FD8D9D94E693980CE55E5A91A91E6F4083` |

Các case mới khóa trực tiếp: undo không POST sớm; transition xung đột bị chặn
trong undo window; refresh đang chạy serialize like/skip; pagination không hiện
exhausted giả; save local không double-write; missing media không giả danh pet;
share không double-submit; viewport 360/390/412/430 và reduced motion không
overflow.

Raw logs nằm tại `output-evidence/day54/logs/`; LCOV cuối nằm tại
`output-evidence/day54/coverage/lcov.info`.
