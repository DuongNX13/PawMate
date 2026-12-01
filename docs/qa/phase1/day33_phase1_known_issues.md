# Day 33 - Known issues sau G4

Ngày cập nhật: 2026-07-17  
Release blocker Phase 1: **không còn**.

| ID | Mức | Trạng thái | Ghi chú |
|---|---:|---|---|
| D32-HARNESS-001 | P1 | CLOSED | Day 21 inject session/Dio/token providers; chạy độc lập hai lần và nằm trong final Android batch PASS. |
| D32-TOOL-001 | P1 | CLOSED | `scripts/dev/pawmate-flutter.ps1` chọn launcher không khoảng trắng, preflight fail-closed và clean Android dependency restore không đổi global config. |
| D33-HARNESS-001 | P1 | CLOSED | Warm sequential Android giữ IME text mặc định; field có stable key, test chọn pet theo ID và ghi qua bound controller. Final batch cùng thứ tự PASS 6/6. |
| KI-P2-DEPS | P2 | OPEN | 38 package runtime/transitive bị lock ở bản cũ và 3 constraint cũ hơn bản resolvable; production npm audit hiện 0 vulnerability. Nâng dependency phải là lane riêng. |
| KI-P2-DESKTOP | P2 | OPEN | Raw Windows/Linux desktop plugin symlink vẫn cần Developer Mode. `android-pub-get` chỉ tắt hai desktop feature trong tiến trình và phục hồi env; G4 chỉ claim Android. |
| KI-P2-VISUAL-HISTORY | P2 | OPEN | `mobile/test/visual/failures` còn ảnh failure lịch sử; fresh golden suites PASS. |
| KI-P2-PLATFORM-PROOF | P2 | OPEN | Chưa claim iOS hoặc physical-device proof; Android emulator API 34 là device target của G4. |
| KI-P2-CHECKLIST | P2 | OPEN | Ba Knowledge Vault checklist theo global rule không tồn tại ở path máy hiện tại; roadmap, QA matrix và repo gates được dùng thay thế. |

P0 = 0, P1 = 0. Các mục P2 trên không làm sai behavior/contract Phase 1 và không chặn Day 34.
