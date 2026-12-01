# Day 33 - Phase 1 Fix, Full Retest và G4 Sign-off

Ngày hoàn tất: 2026-07-17  
Loại ngày: FIX/INTEGRATION/GATE  
Trạng thái: **PASS - G4 SIGNED**.

Day 33 đã đóng toàn bộ P1 từ Day 32 và một flake warm-sequential phát hiện trong retest. Baseline Phase 1 hiện có 16/16 màn hình và 22/22 impact với code-test-evidence; P0 = 0, P1 = 0.

## Fixes

1. Day 21 integration inject session, Dio và pet token vào đúng Riverpod providers trước khi `PawMateApp` chạy, nên clean app không còn bị auth guard đẩy về Login.
2. `scripts/dev/pawmate-flutter.ps1` resolve fail-closed sang Flutter SDK path không khoảng trắng. Lệnh `android-pub-get` tắt Windows/Linux desktop chỉ trong child process, tránh yêu cầu Developer Mode cho Android clean restore và không thay đổi global config.
3. Reminder integration chọn pet bằng ID, dùng stable field/button keys và bound controller để loại IME state leakage khi nhiều integration file chạy nối tiếp. Không thay đổi layout; widget keyboard tests và goldens vẫn PASS.

## Final gates

| Gate | Kết quả |
|---|---|
| Focused Home/Pet/Profile + golden | PASS 36/36 |
| Focused Reminder/Notification + golden | PASS 16/16 |
| Clean -> Android dependency restore | PASS, exit 0 |
| Full mobile + coverage | PASS 259, intentional skip 1; 79.55% lines |
| Flutter analyze | PASS, 0 issue |
| Backend | PASS 18 suites, 95 tests |
| Backend build/lint/Prisma/audit | PASS; 0 production vulnerability |
| Android critical batch | PASS 6/6 in one sequential invocation |
| Visual/manual smoke | Fresh affected goldens PASS; Day 31 16-screen contact-sheet baseline unchanged; Android journeys show no fatal/functional regression |
| Debug APK | PASS; SHA-256 `5938EF1B44C6D8CD00F91CA4673665B3B1DC92FE34A327BB2C69252EAD263CCB` |

## Sign-off

G4 được ký. Day 34 Rescue schema/migration foundation được mở theo roadmap; không mang P0/P1 Phase 1 sang Stage D.

Artifacts:

- [G4 gate matrix](../qa/phase1/day33_g4_gate_matrix.md)
- [Known issues](../qa/phase1/day33_phase1_known_issues.md)
- [Day 32 consolidated defects](../qa/phase1/day32_phase1_consolidated_defects.md)
