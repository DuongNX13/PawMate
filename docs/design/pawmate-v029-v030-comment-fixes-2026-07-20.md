# PawMate v0.29/v0.30 comment-fix closure

Generated: 2026-07-20  
Scope: Figma file `zPyYIN058igxtbj44G30o8`, page `PawMate Stitch Intake` (`2:2`).

## Kết quả

Đã hoàn tất các comment UI trên v0.29 full-flow (`442:2`) và v0.30 responsive (`444:3050`). Code Flutter không bị sửa trong pass này.

### Bảo toàn và rollback

- Snapshot trước chỉnh sửa: `447:4266`, tên `PawMate v0.29 SNAPSHOT BEFORE COMMENT FIXES 2026-07-20 - DO NOT EDIT`, đã khóa.
- v0.27 `382:87177` và v0.28 `426:8956` không bị chỉnh.
- `v029-section-442-2-before.png`, `v029-snapshot-447-4266-locked.png` và bản final re-export scale 0.25 cùng SHA-256: `F2EB1A658B56CFD6ADB079C21E14A9675CA6C05720C5A10A3ABABC1735F1D045`.
- Manifest/ảnh backup: `docs/design/artifacts/v029-comment-fixes-before-2026-07-20/`.

### Rescue icon

- Dùng đúng raster source của v0.27: inactive `382:87411`, active `382:88056`.
- Đã thêm 42 image-filled rectangle: 34 Brown inactive (`#5C3C25`) và 8 White active (`#FFFFFF`), phủ 27 nav v0.29 + 15 nav v0.30.
- 42 Material Icons `pets` cũ bị ẩn; ảnh mới giữ kích thước `28x28`, không làm đổi touch target.
- Asset cuối: `docs/design/assets/icons/rescue-shield-v029-brown-exact.png` (SHA-256 `E792BDE17FA24BF937A181E0EFFCC0215EDE24E9E814E0F05B6239AB6EEFD939`) và source active `rescue-shield-v027-active-white.png` (SHA-256 `149DA90419B9222B5B261ADA536C36660E0950A6F235BA8B0B75D4B7D6D83556`).

### Typography, field và CTA

- 17 local text styles namespace `PawMate Chocomint/Type/*`; 448/448 node đã link đúng style sau canonicalize các action row compact.
- 40/40 input value đã được đưa vào content box; 132 semantic button/CTA group và 62 chip group đã căn theo shape, icon và label.
- Cụm bottom-nav giữ contract compact (shell 70 px, active pill 68 px); CTA thường/fixed vẫn giữ touch target tối thiểu 48 px.

### Golden/Home và responsive

Đã sửa card `Tìm nhà cho Golden` ở v0.29 và ba viewport v0.30 (`360x800`, `412x915`, `430x932`) với ảnh, title đầy đủ, metadata, chip `NHẬN NUÔI`, link `Xem thêm`; bản 360 được bổ sung CTA phòng khám và tránh đè bottom-nav.

## QA gates

| Gate | Kết quả |
|---|---:|
| v0.29 final PNG export | 56/56 |
| v0.30 final PNG export | 15/15 |
| Rescue image import | 42/42, lỗi 0 |
| Typography link | 448/448 |
| Input layout | 40/40 |
| Visible text vượt biên ngang | 0 |
| Actionable text overflow (button/input/chip) | 0 |
| Below-fold continuation | 2, có chủ đích |

Parity còn lại được phân loại là responsive có chủ đích: emergency text ellipsis, scroll affordance ở viewport cao hơn, và số rescue item phụ thuộc chiều cao màn. P1-12 360 đã đủ bốn filter; P1-08 đã loại fragment `ngay` thừa.

## Roadmap impact

Không phát sinh Day mới và không đổi membership matrix:

- **MUST REWORK:** Day `9, 10, 13, 14, 18, 19, 23, 24, 27, 28`.
- **MUST REVALIDATE:** Day `6, 11, 12, 15, 16, 20, 21, 25, 26, 29, 30, 31, 32, 33`.
- **UNAFFECTED:** Day `1, 2, 3, 4, 5, 7, 8, 17, 22, 34`.

Day 34 vẫn `IN PROGRESS`: cloud migration/Supabase postflight là blocker backend riêng, không được đánh dấu PASS chỉ vì Figma đã hoàn tất. Sau khi Day 33 ký lại visual addendum, mới dùng baseline này cho các Day Phase 2 tiếp theo.

## Giới hạn bằng chứng

Đây là Figma/handoff QA. Chưa claim runtime Flutter keyboard focus, loading/error semantics, golden diff, integration hoặc accessibility execution; các gate đó thuộc change-control Day 11-33.
