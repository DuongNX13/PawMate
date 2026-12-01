# Day 60 — P2-13 Health Hub và P2-14 Notification Preferences

Trạng thái: `PASS`  
Ngày: 2026-07-29

## Delivered

- P2-13 tại `/health/knowledge`: tóm tắt thú cưng, bốn công cụ sức khỏe,
  entry nhắc lịch, nội dung kiến thức bundled có bộ lọc và CTA hỗ trợ khẩn cấp.
- CTA khẩn cấp chuyển sang `/vets/map?source=health-emergency` đồng thời bật
  bộ lọc `24/7`, `đang mở`, bán kính 3 km và sắp xếp curated.
- P2-14 tại `/profile/notifications`: tải/lưu preference authoritative từ
  Day 59, draft cục bộ, checkbox semantics, khung giờ yên lặng mặc định
  `22:00–07:00`, success/failure/retry và mở lại dữ liệu đã lưu.
- Route registry, Health timeline entry và Notification Center settings entry
  đã nối vào hai route mới.
- Layout Chocomint thích ứng 320 dp với text scale 2.0; hai golden canonical
  390x844 đã được khóa.

## Verification

| Gate | Kết quả |
|---|---|
| Day 60 + router focused | 68/68 PASS |
| Golden canonical | 2/2 PASS, rerun ổn định |
| Mobile full regression | 629 pass / 1 intentional skip / 0 fail |
| Flutter analyze | 0 issues |
| Day 60 changed-module line coverage | 421/439 = 95.90% |
| Full mobile line coverage | 12,403/14,784 = 83.89% |
| Android debug build | PASS |
| APK | 196,001,731 bytes; SHA-256 `431A74716F92DD666562BF587E953DCAF4F4BC63F7D212A04B8C2670C7DDB295` |
| Dependency audit | PASS; dependency files unchanged, baseline outdated report retained |
| Evidence manifest | 42 inputs / active writers 0 / mismatches 0 / revalidation PASS |

## Known non-blocking

- Một mobile test skip có chủ đích là baseline đã biết, không thuộc Day 60.
- Coverage toàn repo 83.89% chưa đạt 90%; contract áp dụng cho module thay đổi
  đã đạt 95.90%.
- `flutter pub outdated` ghi nhận 35 package có thể nâng trong lockfile và
  10 direct dependency bị constraint giữ ở bản cũ. Day 60 không đổi dependency,
  nên không tự ý upgrade.
- Hosted iOS vẫn thuộc lane G4C đã tách trước đó; Day 60 không claim bằng chứng
  native iOS từ Windows lane.

Không còn blocker Day 60. Day 61 có thể mở.
