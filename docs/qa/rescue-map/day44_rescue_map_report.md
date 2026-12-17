# Day 44 — P2-05 Rescue Map

Ngày: 2026-07-27

Implementation: `9e5c6a7`

Kết luận sản phẩm: **PASS**

Trạng thái gate: **PASS_PRODUCT_SCOPE_WITH_ENVIRONMENT_NOTE**

## Phạm vi đã hoàn thành

- Route `/rescue/map` hiển thị màn bản đồ thật khi `rescueBrowse=true` và vẫn
  fail-closed khi flag tắt.
- Map, danh sách, marker và marker-card dùng chung một `RescueMapState`.
- Bộ lọc trạng thái, loài và thời gian được ghép vào cùng truy vấn; thao tác
  chọn marker phản ánh ngay trong bottom sheet.
- Có luồng lấy vị trí trong bán kính 5 km và danh sách mới cập nhật khi người
  dùng từ chối quyền vị trí.
- Permission denied, location service disabled, timeout, API error, empty và
  tile-map unavailable đều có trạng thái riêng; danh sách công khai vẫn dùng
  được khi map không khả dụng.
- Bottom sheet co giãn theo chiều cao màn hình; CTA chuyển thành full-width ở
  màn hẹp hoặc text scale lớn để không tràn.

## Hợp đồng riêng tư

- UI chỉ hiển thị `areaLabel`, tọa độ xấp xỉ và vòng bán kính riêng tư.
- Không hiển thị địa chỉ chính xác, pin chính xác, tọa độ, nút chỉ đường hoặc
  dữ liệu vị trí nhạy cảm.
- Semantics của marker dùng cụm “khu vực ước tính”; test xác nhận không có
  latitude/longitude hay địa chỉ chính xác.

## Verification

| Gate | Kết quả |
|---|---|
| Day 44 feature/widget | `6 PASS`, fail `0` |
| Day 44 golden | `2 PASS`, fail `0` |
| Changed-module line coverage | `438/538 = 81.41%` — PASS ngưỡng 80% |
| Full mobile | `458 PASS`, `1 intentional skip`, fail `0` |
| Flutter analyze | PASS, 0 issue |
| Dart format | PASS, 9 file, 0 file cần sửa |
| Android staging debug build | PASS; SHA-256 trong verification JSON |
| Responsive | PASS tại 390x844 và 360x800/text scale 1.3 |
| Accessibility | Marker/CTA đạt vùng chạm; semantics chỉ công bố khu vực xấp xỉ |
| P0/P1 | `0 / 0` |
| Protected paths | PASS với exact 50-path owner delta; không rebaseline |

Hai golden chuẩn:

- `mobile/test/visual/goldens/day44/p2-05-rescue-map-390x844.png`
- `mobile/test/visual/goldens/day44/p2-05-rescue-map-marker-sheet-390x844.png`

## Evidence boundary và residual risk

- Test runner Windows không được inject `TOMTOM_MAPS_API_KEY`; do đó canvas
  thật dùng OSM fallback có attribution và `flutter_map` in cảnh báo chính sách.
- Runtime mặc định ưu tiên TomTom khi có key. Trước khi bật
  `rescueBrowse=true` ở production, release workflow phải inject provider/key
  đã được phê duyệt.
- Đây không phải blocker Day 44 vì map có fallback danh sách rõ ràng, Android
  build PASS và production flags hiện vẫn `false/false`.
- VoiceOver vẫn thuộc G4C; Windows lane chỉ claim widget semantics.

## Sign-off

Day 44 đáp ứng DoD: map/list đồng nhất trạng thái, fallback vẫn sử dụng được,
bottom sheet không che CTA bắt buộc và không làm lộ vị trí chính xác. Cho phép
mở Day 45; không cần rebaseline protected paths.
