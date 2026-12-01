# Day 104 — Rescue sync, owner enforcement và feature flags

**Decision: PASS**  
Run: `closure-20260917-1439`  
Dependency: `D103-ANDROID-REVALIDATION-20260917 = PASS`

## Kết quả

- Publish giữ lại `RescueCaseDetail` authoritative do backend trả về và đồng
  bộ Home, Map, Detail qua một coordinator dùng chung.
- Status update của owner đồng bộ Home, Map, Detail qua cùng coordinator;
  comment được đóng như contract cũ.
- Backend tiếp tục enforce owner tại repository/service. Hai negative proof mới
  xác nhận viewer nhận `403` ở service và route, không bị nâng thành owner.
- Bốn raw flag combinations đã được compile/test. `false/true` fail closed về
  `false/false`; ba effective modes là off, browse-only và browse+create.
- Tám surface off gồm Home, Create, Create Details, Detail, Map, Comment,
  Status và Discussion đều fallback an toàn; Rescue read/write/location call
  count bằng 0.
- APK debug production được build không có `dart-define` bật Rescue; defaults
  trong source vẫn là `false/false`.

## Counterfactual và regression

- Pre-fix RED: publish chỉ cập nhật Home nên assertion Map/Detail thất bại.
- Controlled mutation RED: khôi phục Home-only sync làm cùng regression test
  thất bại.
- Final GREEN: publish sync test PASS; focused Day104 7/7; Rescue/router
  215/215; full mobile 879 PASS và 1 skip có sẵn.
- Flutter analyze sạch; APK debug build exit 0.
- Backend focused 39/39; backend full 354 PASS, 10 skip có sẵn; lint và build
  exit 0.
- Mobile line coverage: 15,247 / 17,656 = 86.36%.

## Artifact cuối

- APK SHA-256:
  `01d7ee3c2ff12bfcd056bd60b4aa8933ef8509358271c7f23427cfe339c91616`
  (`192283580` bytes).
- Acceptance manifest:
  `output-evidence/ui-v033-v034-runtime/day-104/windows/closure-20260917-1439/acceptance-manifest.json`.
- Acceptance validation:
  `output-evidence/ui-v033-v034-runtime/day-104/windows/closure-20260917-1439/acceptance-validation.json`.

## Finding ngoài phạm vi Day 104

`npm audit --omit=dev` trả exit 1 với 4 high và 1 moderate advisory trong
dependency graph hiện hữu (`fast-uri`, Prisma config và Fastify). `package.json`
đang là user change có trước; hai lockfile giữ nguyên đúng entry hash. Không
nâng dependency trong lane tích hợp Rescue vì việc đó cần dependency deviation,
compatibility matrix và rollback riêng. Finding này được lưu nguyên trạng,
không được trình bày là audit PASS và không phát sinh từ patch Day 104.

## Ranh giới

- Không đổi schema, API route, backend service, production router, lockfile hay
  feature-flag defaults.
- Không sử dụng output test cũ thay cho final source fingerprint.
- Day 105 được phép bắt đầu sau gate này và vẫn là TEST-only, production writes
  bị cấm.
