# PawMate Day 82 — Shared component catalog

## Contract

Catalog này mô tả implementation dùng chung theo năm anchor đã duyệt. Đây là
foundation cho các screen day sau, không phải route sản phẩm và không thay thế
source icon/navigation trong repo.

## Tokens

- Brand: Deep Teal `#155E63`, Mint `#95D5B2`, Warm Ivory `#F8F3EA`, Cocoa
  `#5C3C25`.
- Typography: Be Vietnam Pro 400/500/600/700; user-facing UI không dùng Inter.
- Spacing: 4, 8, 12, 16, 24, 32, 48, 64.
- CTA: 52dp ở text scale chuẩn, min touch target 48dp; tự nở khi copy wrap hoặc
  text scale accessibility.
- Radius: control 18, card 22, pill 999; border 1/1.5/2dp.
- Motion: 140/180/240ms; skeleton 900ms và tôn trọng reduce motion.

## Primitives

| Primitive | Variants/state | Contract chính |
|---|---|---|
| `PawMateButton` | primary, secondary, ghost, danger; loading/disabled | CTA copy không bị truncate; semantics nêu trạng thái loading |
| `PawMateIconButton` | standard, tonal, filled, danger | tooltip bắt buộc; hit target tối thiểu 48dp |
| `PawMateTextField` | enabled, disabled, read-only, error, required | input trắng/viền rõ; label và error luôn đọc được |
| `PawMateCard` | object, task, raised; interactive | radius/border/elevation dùng token; interactive card >=48dp |
| `PawMateChip` | filter, choice, status | selected có cue ngoài màu; interactive target >=48dp |
| `PawMateBadge` | neutral, info, success, warning, error | semantic status; copy dài được wrap ở accessibility scale |
| `PawMateAvatar` | image/fallback; optional action | crop giữa ảnh; fallback chữ; action target >=48dp |
| `PawMateMedia` | image/placeholder/error; optional action | cover + center; clip và border thống nhất; semantic label |
| `PawMateSkeleton` | rectangle/circle; animated/static | non-semantic; tắt animation theo OS setting |
| `PawMateStatus` | neutral, attention, success, error, unresolved, resolved | icon + text, không chỉ dựa vào màu |
| `PawMateStateView` | empty, error, offline, success | title/message/action có recovery hierarchy và scroll ở text scale 2 |

## Không thuộc Day 82

- Bottom navigation, app shell, safe area, fixed CTA bar, responsive frames,
  platform-adaptive modal/picker và golden harness thuộc Day 83.
- Feature screen, route, API, schema, SRS và Figma history không được thay đổi.
