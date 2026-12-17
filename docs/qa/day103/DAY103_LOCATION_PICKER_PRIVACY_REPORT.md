# Day 103 — Rescue Location Picker và privacy blur

## Kết luận

**PASS — D103-EXIT-20260904.** DT-09 đã thay picker tọa độ giả bằng map/GPS thật, có lựa chọn thủ công khi quyền vị trí bị từ chối hoặc map không tải được, và buộc chủ tin xác nhận trước khi ghi vào draft.

Day 104 chưa được triển khai trong lane này.

## Phạm vi đã hoàn thành

- Live picker dùng `flutter_map`; camera thế giới ban đầu chỉ là viewport, không tạo location trong draft.
- GPS dùng `RescueLocationService`; kết quả chỉ là preview cho đến khi bấm `Xác nhận vị trí`.
- Tap map, nhập vĩ độ/kinh độ thủ công, retry map và cancel đều có hành vi xác định.
- Tọa độ được kiểm tra finite và đúng miền latitude/longitude.
- Kết quả GPS cũ bị bỏ qua nếu người dùng đã chọn map/nhập tay trong lúc request đang chạy.
- Mobile gửi địa chỉ đầy đủ vào vùng private của owner; backend sinh `publicLocation` approximate và không trả private location, số nhà, tọa độ exact hoặc contact nhạy cảm qua public read API.
- Public area-label projector loại cả số điện thoại và email nhúng trong địa chỉ.
- Media sanitizer hiện hữu được chạy lại, tiếp tục chứng minh metadata bị loại bỏ.
- Ba fake-map golden deterministic: default 390×844, selected 430×932, map unavailable 320×568 ở text scale 2.0.

## Counterfactual và kiểm thử

| Gate | Kết quả |
|---|---:|
| Picker feature trước implementation | RED, exit 1 |
| Privacy contact redaction trước fix | RED, exit 1 |
| Controlled mutation xóa exact owner address | RED, exit 1 |
| Mobile focused Day 102/103 | 14/14 PASS |
| Backend privacy/write/read/media focused | 102/102 PASS |
| Flutter full regression | 818 PASS, 1 conditional local-auth skip |
| Backend default regression | 352 PASS, 10 conditional database skips |
| PostgreSQL rescue persistence lane | 8/8 PASS |
| Visual Day 102 compatibility + Day 103 | 7/7 PASS |
| Flutter analyze | 0 issue |
| Backend lint/build | PASS/PASS |
| Android debug APK build | PASS |
| Offline cached dependency audit | 0 high, 0 critical trên 722 dependencies |

Coverage:

- Flutter line coverage: `15142/17600 = 86.03%`.
- Backend line coverage: `82.63%`.
- `rescue-location-privacy.ts`: `98.46%` line coverage.

## Bảo vệ anchor và rollback

- 7/7 protected-path hash không đổi: Home/Pet, Vet, Health, Rescue Home post-Day101, bottom navigation, navigation và router.
- Profile vẫn trùng exact A0 hash.
- Không có tọa độ mẫu Day 103 trong production picker source.
- `P:` đã được tháo; `mobile/android/local.properties` trở về Flutter SDK canonical trên `D:`.
- APK SHA-256: `e69c72eb2aaa7c36c5d32740d32ab041d1fab40c38e2f0b0c6ea83aa1063c3ad`.

## Bằng chứng

- Validator: `output-evidence/ui-v033-v034-runtime/day-103/windows/day103-validation.json`.
- Raw command logs/results: `output-evidence/ui-v033-v034-runtime/day-103/windows/`.
- PostgreSQL proof: `output-evidence/ui-v033-v034-runtime/day-103/windows/persistence/result.json`.
- APK: `output-evidence/ui-v033-v034-runtime/day-103/windows/pawmate-day103-location-picker-debug.apk`.
- Golden source: `mobile/test/visual/goldens/day103/`.

## Giới hạn không được claim

- Không có Android device kết nối, vì vậy chưa claim GPS/permission system dialog hoặc TalkBack trên thiết bị thật.
- Không chạy iOS compile/render hoặc VoiceOver trong Windows lane.
- Online `npm audit` không trả kết quả trong cửa sổ bounded; không retry. Offline cache audit hoàn tất và báo 0 high/critical.

Các giới hạn trên không chặn contract Day 103 trong roadmap, nhưng phải được tái kiểm tra ở lane device/cross-platform tương ứng.
