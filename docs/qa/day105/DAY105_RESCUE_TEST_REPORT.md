# Day 105 — Rescue Functional, Privacy và Android TEST

Ngày đóng: 2026-09-17  
Gate: `D105-EXIT-20260917`  
Kết quả: **PASS — 18/18**

## Kết luận

Day 105 xác nhận build/source đóng băng sau Day 104 giữ đúng hành vi Rescue,
quy tắc privacy, quyền owner/viewer, feature flags và hành trình đọc quan trọng
trên Android API 35. Không có production source hoặc production flag nào được
thay đổi trong lane TEST-only này.

## Kết quả chính

- Flutter Rescue/privacy/golden: **164 PASS**, exit `0`.
- Backend Rescue/privacy/owner contract: **148 PASS**, exit `0`.
- Bốn mode flag chạy mới: `off`, `false/true fail-closed`, `browse-only`,
  `browse+create`; mỗi mode **7 PASS**.
- APK Day 104 có SHA-256
  `01d7ee3c2ff12bfcd056bd60b4aa8933ef8509358271c7f23427cfe339c91616`;
  file cài trên emulator được pull lại và khớp đúng hash.
- Production APK cold-launch ổn định, zero fatal/ANR/platform-channel error.
- Test-only API 35 journey Home → marker → selected card → đúng case detail:
  **PASS**; nguồn dữ liệu là deterministic fake và không có production write.
- Rescue Home tại viewport 320×568, text scale 2.0 trên API 35: **PASS**.
- Evidence data scan: **PASS**, 0 token, email/số điện thoại thật hoặc tọa độ
  người dùng chính xác; Android UID/HAL identities được phân loại rõ ràng.
- Cleanup/provenance: **PASS**; emulator dừng, settings không đổi, clone đã xóa,
  AVD gốc không đổi và `P:` không còn mapping.

## Traceability 18 dòng

| ID | Kết quả | Oracle chính |
|---|---|---|
| D105-01 | PASS | Collapse/expand tại chỗ, tối đa năm ca |
| D105-02 | PASS | Marker mở đúng selected-case card |
| D105-03 | PASS | CTA mở đúng case detail |
| D105-04 | PASS | Detail authoritative + loading/error recoverable |
| D105-05 | PASS | Review không publish sớm; Back giữ draft |
| D105-06 | PASS | Confirm publish một lần; Home/Map/Detail đồng bộ |
| D105-07 | PASS | Deny/service-off vẫn dùng manual fallback sạch |
| D105-08 | PASS | Public approximate; precise owner-only |
| D105-09 | PASS | Không rò house/contact/media data |
| D105-10 | PASS | Owner update thành công; viewer trả 403 |
| D105-11 | PASS | Map unavailable có retry/manual và phục hồi |
| D105-12 | PASS | Flag off: tám surface, zero API/location call |
| D105-13 | PASS | Browse-only/full chỉ lộ action được phép |
| D105-14 | PASS | Create-only fail-closed; mặc định false/false |
| D105-15 | PASS | Narrow viewport + text scale 2.0 usable |
| D105-16 | PASS | Critical read-only journey trên API 35 |
| D105-17 | PASS | Zero fatal/ANR/platform-channel error |
| D105-18 | PASS | Evidence privacy/secret scan sạch |

## Harness incidents được giữ lại

1. Lần build integration đầu tiên lỗi transient ở `compressDebugAssets`. First
   failure được giữ; task diagnostic chạy thành công và bounded rerun PASS.
2. Screenshot API bên trong integration test làm harness đứng. Screenshot được
   chuyển sang ADB capture; cùng hành trình sản phẩm sau đó PASS.
3. Một diagnostic mở rộng, ngoài denominator, gặp ADB offline/DDS khi liên tục
   uninstall/reinstall nhiều APK test. Kết quả này không được dùng để tạo PASS;
   D105-15 và D105-16 có log PASS độc lập, còn device crash scan vẫn sạch.

## Residual risk

- Không có local PostgreSQL hoặc Docker runtime, nên không có live persistence
  proof mới. Owner/privacy được kiểm tra mới ở route, service, repository và
  contract layers; đây không phải bằng chứng production DB live.
- APK production chính xác được hash/cài/cold-launch. Hành trình dữ liệu xác
  định dùng integration APK test-only biên dịch từ cùng production source đóng
  băng; hai loại artifact không bị đánh đồng.

## Evidence

- Manifest: `output-evidence/ui-v033-v034-runtime/day-105/android/closure-20260917-145502/acceptance-manifest.json`
- Acceptance validation: `output-evidence/ui-v033-v034-runtime/day-105/android/closure-20260917-145502/acceptance-validation.json`
- Cleanup validation: `output-evidence/ui-v033-v034-runtime/day-105/android/closure-20260917-145502/cleanup-validation.json`
- Data scan: `output-evidence/ui-v033-v034-runtime/day-105/android/closure-20260917-145502/data-scan.json`

