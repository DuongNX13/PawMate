# Day 87 — Health, Rescue và Profile anchor runtime parity

## Kết quả

**PASS — `D87-EXIT-20260828`.** Ba anchor Health, Rescue và Profile đã được
đồng bộ runtime theo hierarchy đã duyệt; bottom navigation, active capsule và
Rescue shield không có drift.

## Thay đổi đã thực hiện

- Health: nén khoảng cách hero/filter/timeline và card density để ba event chính
  đọc được rõ hơn mà không thay đổi dữ liệu hay CTA.
- Rescue: giữ map là visual stage lớn theo breakpoint (`208/240/252dp`), nén
  “Báo mất”, mặc định preview hai ca và hỗ trợ `Xem thêm`/`Thu gọn` cho danh sách.
- Profile: chuyển account hero sang hierarchy ngang, thêm CTA `Xem tất cả` có
  route thật, nén pet card/settings để đủ năm mục trên màn hình nhỏ.
- Không sửa router, backend, native Android/iOS, bottom-nav source hay navigation
  icon assets.

## Counterfactual RED → GREEN

- Anchor parity trước sửa: `red-before-anchor-parity.result.json`, exit `1`.
- Rescue collapsed-preview trên source pre-Day87: `red-before-rescue-collapse.result.json`,
  exit `1`; script xác nhận production source được restore sau controlled mutation.
- Sau sửa: focused suite `24/24` PASS và Rescue collapsed-preview PASS.

## Gate đã chạy

| Gate | Kết quả |
|---|---:|
| Health/Rescue/Profile focused widget | 24/24 PASS |
| Golden Health/Rescue/Home+Profile, không update | 25/25 PASS |
| `flutter analyze --no-pub` | exit 0, 0 issue |
| Full Flutter regression | 768 PASS, 1 skip |
| Production baseline/current | 396/396 |
| Production drift | đúng 4/4 allowlisted files |
| Added/removed production file | 0/0 |
| Bottom nav/navigation asset drift | 0 |
| Original-size screenshots | 9/9 PASS |

## Visual QA

- Health: `320×568`, `390×844`, `430×932`.
- Rescue: `360×844`, `390×844`, `430×932`.
- Profile: `360×800`, `390×844`, `430×932`.
- Không phát hiện overflow, text collision, CTA thiếu/thừa hoặc bottom-navigation
  drift trong chín artifact đã duyệt ở độ phân giải gốc.

## Evidence

- Validation: `output-evidence/ui-v033-v034-runtime/day-87/windows/day87-validation.json`.
- Screenshot manifest: `output-evidence/ui-v033-v034-runtime/day-87/windows/screenshots/manifest.json`.
- Raw command logs/result JSON: `output-evidence/ui-v033-v034-runtime/day-87/windows/`.
- Contract: `docs/management/contracts/day87/day87-contract.json`.

## Phạm vi chưa claim

Hosted iOS compile/render và VoiceOver vẫn thuộc G4C Day 118–124; chúng không
thuộc gate Day 87 và không được dùng làm bằng chứng PASS ở đây.
