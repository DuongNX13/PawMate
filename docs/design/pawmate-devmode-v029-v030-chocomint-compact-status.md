# PawMate Dev Mode v0.29/v0.30 Chocomint Compact Status

Generated: 2026-07-20

## Verdict

`PASS` cho baseline thiết kế Figma mới và hồ sơ handoff. Bản full-flow v0.29 đã đổi 56/56 màn sang Chocomint và chuẩn hóa bottom navigation theo mẫu compact. Bản v0.30 đã port cùng rule sang 5 màn lõi tại 3 viewport mobile.

Kết quả này chưa đồng nghĩa code Flutter đã đổi theo thiết kế. Phần implementation, golden và regression phải đi qua change-control trong báo cáo impact riêng.

## Source preservation

- v0.27 source giữ nguyên: `382:87177`.
- v0.28 responsive source giữ nguyên: `426:8956`.
- v0.29 full-flow mới: `442:2`.
- v0.30 responsive proof mới: `444:3050`.
- Reference cũ được giữ cạnh native frame và đổi prefix thành `LegacyReferencePNG/v0.27/*` hoặc `LegacyResponsiveReference/v0.28/*`; reference không được dùng làm UI thật.

Figma:

- [v0.29 full flow](https://www.figma.com/design/zPyYIN058igxtbj44G30o8/Pawmate-Desgin?node-id=442-2)
- [v0.30 responsive core](https://www.figma.com/design/zPyYIN058igxtbj44G30o8/Pawmate-Desgin?node-id=444-3050)

## Compact navigation contract

Phần được thu gọn là cụm bottom navigation được khoanh trong ảnh mẫu, không phải thu nhỏ mọi nút hành động một cách đồng loạt.

| Thuộc tính | Baseline cũ | Baseline mới |
|---|---:|---:|
| Bottom-nav shell | 88 px | 70 px |
| Active pill | 88 px | 68 px |
| Shell radius | 24 px | 24 px |
| Active radius | 22 px | 22 px |
| Nav icon | raster 30 px | Material icon editable 28 px |
| Active label offset từ đáy | 33 px | 23 px |
| Inactive label offset từ đáy | 33 px | 21 px |
| Action touch target | >= 48 px | giữ >= 48 px |

CTA thường và fixed CTA không bị ép nhỏ dưới 48 px. Điều này giữ vùng chạm an toàn trong khi bottom navigation vẫn đạt mật độ giống hình tham chiếu.

## Chocomint palette

| Style | Hex | Vai trò |
|---|---|---|
| Mint | `#95D5B2` | accent, selected soft surface, success support |
| Brown | `#5C3C25` | chữ chính, icon trung tính, critical/error kèm icon hoặc copy |
| Light Beige | `#E9F5DB` | app canvas và nền mềm |
| Deep Green | `#2D6A4F` | primary action, active navigation, strong status |
| White | `#FFFFFF` | card surface và nội dung trên nền đậm |

Năm local paint style đã được tạo và xác minh trong Figma dưới namespace `PawMate v0.29 Chocomint/Color/*`.

Contrast trên màu đặc:

- White / Deep Green: `6.39:1` — pass.
- White / Brown: `9.87:1` — pass.
- Brown / Mint: `5.84:1` — pass.
- Brown / Light Beige: `8.72:1` — pass.
- Deep Green / Light Beige: `5.64:1` — pass.
- White / Mint: `1.69:1` — không dùng cho text/icon cần đọc.

## Editable icon migration

- v0.29: 135 nav icon + 322 UI icon raster cũ được ẩn; 457 Material Icon text node editable được tạo thay thế.
- v0.30: 75 nav icon + 141 UI icon raster cũ được ẩn; 216 Material Icon text node editable được tạo thay thế.
- Ảnh thú cưng, ảnh người dùng, bản đồ và illustration tiếp tục giữ màu tự nhiên; chúng là nội dung, không phải UI chrome.
- Năm glyph không có trong font Material Icons hiện tại được map an toàn: `distance -> location_on`, `draft -> mail`, `home_health/pill/stethoscope -> medical_services`.

## Verification

| Gate | v0.29 | v0.30 |
|---|---:|---:|
| Native screens | 56 | 15 |
| Legacy references preserved | 56 | 15 |
| Expected screen sizes | 56/56 at 390x844 | 5/5 at 360x800, 5/5 at 412x915, 5/5 at 430x932 |
| Palette outliers trong UI styles | 0 | 0 |
| Compact-nav geometry failures | 0 | 0 |
| New icon overflow | 0 | 0 |
| Screenshot exports | 56/56 | 15/15 |

Representative visual review đã chạy cho Login, Health Timeline, Reminder Calendar, Rescue Home, Shelter Chat, Login Failure, Loading Skeleton, Empty First Pet, Location Permission, Chat Send Failure, Map Unavailable và 5 màn core responsive. Skeleton đã được tăng tương phản bằng Mint 30% sau vòng review. Không thấy text/nav/icon overflow trong các mẫu này.

## Comment-fix closure 2026-07-20

Đã đóng các comment UI trên baseline v0.29/v0.30 mà không sửa code Flutter:

- Rescue bottom-nav dùng đúng silhouette khiên + đầu thú từ v0.27 (`382:87411` inactive, `382:88056` active). Đã import 42 image node mới (v0.29: 27, v0.30: 15), Brown `#5C3C25` cho inactive và White `#FFFFFF` cho active; 42 glyph `pets` cũ được ẩn.
- Đã chuẩn hóa 17 local text styles Chocomint và link 448/448 text node vào style; 12 action-row labels được canonicalize sang `Button Compact 14-20` vì chiều cao thực tế dưới 44 px.
- Đã căn lại 40/40 input value, 132 nhóm button/CTA và 62 nhóm chip; giữ touch target CTA thường từ 48 px trở lên.
- Card “Tìm nhà cho Golden” đã đủ ảnh, tên, metadata, chip `NHẬN NUÔI` và link `Xem thêm` trên v0.29 và cả 360/412/430 của v0.30. Bản 360 được bổ sung CTA phòng khám bị thiếu và giảm chiều cao card để không đè bottom-nav.
- Structural gate cuối: 0 text visible vượt biên ngang màn; 0 actionable text overflow trong button/input/chip theo semantic audit. Hai text nằm dưới mép viewport (`P2-06/1 giờ trước`, `P2-14/Giờ yên tĩnh`) là nội dung tiếp nối theo chiều dọc, không phải clipping ngang.
- Parity v0.29→v0.30: P1-12 360 đã đủ `Tất cả/Vaccine/Cân nặng/Thuốc`; P1-08 không còn fragment `ngay`; khác biệt còn lại chỉ là ellipsis khẩn cấp và số item/scroll affordance theo viewport.

Rollback proof: root khóa `447:4266` là bản snapshot trước chỉnh sửa; ảnh scale 0.25 trước và sau export có cùng SHA-256 `F2EB1A658B56CFD6ADB079C21E14A9675CA6C05720C5A10A3ABABC1735F1D045`. Bộ ảnh cuối: [v0.29 56 màn](artifacts/v029-v030-comment-fixes-2026-07-20/final/v029) và [v0.30 15 màn](artifacts/v029-v030-comment-fixes-2026-07-20/final/v030). Chi tiết đầy đủ nằm trong [comment-fix report](pawmate-v029-v030-comment-fixes-2026-07-20.md).

Scope gate: đây là bằng chứng Figma/handoff; chưa phải proof runtime Flutter. Keyboard focus, loading/error semantics, golden diff và integration tests vẫn phải chạy theo change-control ở Day 11-33.

Artifacts:

- [56 screenshot v0.29](artifacts/v029-chocomint-compact/screens)
- [15 screenshot v0.30](artifacts/v030-chocomint-responsive/screens)
- Ví dụ [P1-14 Reminder Calendar](artifacts/v029-chocomint-compact/screens/p1-14-p1-14-reminder-calendar.png)
- Ví dụ [P1-12 Health 412x915](artifacts/v030-chocomint-responsive/screens/412x915-p1-12-p1-12-health-timeline.png)

## Scope notes

- PawMate hiện là mobile app; proof responsive áp dụng cho 360/412/430, không mở thêm desktop web breakpoint ngoài scope.
- `get_variable_defs` của Figma MCP đã timeout hai lần, nên pass này dùng local paint styles đã xác minh thay vì Variables. Đây không chặn handoff màu, nhưng có thể được nâng cấp thành Variables khi plugin ổn định.
- Historical v0.27/v0.28 không bị sửa hoặc xóa. Mọi implementation mới phải lấy v0.29/v0.30 làm visual source of truth.

## Roadmap impact

Phạm vi rework và revalidation Day 1-34 nằm tại [PawMate v0.29 Chocomint UI rework impact](../management/pawmate_v029_chocomint_ui_rework_impact_2026-07-20.md).
