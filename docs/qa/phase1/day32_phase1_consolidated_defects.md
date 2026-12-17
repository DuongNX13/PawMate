# Day 32 - Consolidated defects Phase 1

Ngày triage: 2026-07-17  
Cập nhật Day 33: cả hai finding P1 đã CLOSED và G4 đã ký.

| ID | Sev | Trạng thái | Phạm vi | Expected | Actual / bằng chứng | Owner / exit condition |
|---|---:|---|---|---|---|---|
| D32-HARNESS-001 | P1 | CLOSED DAY 33 | `integration_test/day21_auth_home_pet_profile_gate_test.dart` | API login session phải được đưa vào app/provider trước khi chờ Home | Test login API thành công nhưng pump `PawMateApp` bằng `ProviderScope` rỗng; clean app bị auth guard chuyển Login nên không thấy `PetHomeScreen`. Repro: `codex-rtk-safe-20260717-125437-b5aa78e9.filtered.txt`. Sản phẩm vẫn PASS qua Day 20 Android 1/1. | Session/Dio/token providers được inject; độc lập và final batch PASS |
| D32-TOOL-001 | P1 | CLOSED DAY 33 | Flutter gate trên Windows | Clean host/Android build phải dùng cùng SDK path hợp lệ | PATH trỏ `D:\My Playground\tools\flutter`; native hook `objective_c` gọi Dart không quote và fail ở `D:\My`. Alias `D:\flutter` + clean Gradle chạy full mobile, Android và APK PASS. | Repo safe launcher + `android-pub-get`; clean restore/full/Android/APK PASS |

## Observations không chặn Day 33

- `flutter pub outdated --no-dev-dependencies`: 38 dependency bị lock ở bản cũ, 3 constraint cũ hơn bản resolvable. Đây là P2 maintenance; không tự upgrade trong regression gate. Evidence: `C:\Users\duongnx\.codex\output-evidence\day32\codex-rtk-safe-20260717-125958-f1168c95.filtered.txt`.
- `npm audit --omit=dev --audit-level=high`: 0 vulnerability.
- Ba Knowledge Vault checklist được global rule nêu không tồn tại ở đường dẫn máy hiện tại; đã dùng roadmap, QA matrix và repo gates làm checklist thay thế. Đây là evidence-process gap, không phải defect sản phẩm.
- Day 31 còn ảnh failure lịch sử trong `mobile/test/visual/failures`; fresh visual suite PASS, nên giữ ở P2 evidence hygiene.
- Không claim iOS/real-device; Day 32 dùng Android emulator API 34 và test/widget/backend trên Windows.
