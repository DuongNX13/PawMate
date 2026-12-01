# Day 32 - Phase 1 Full Regression và Integration Test

Ngày hoàn tất: 2026-07-17  
Loại ngày: TEST/GATE PREP  
Trạng thái: **PASS DoD Day 32; G4 chưa ký**.

Day 32 đã thực thi và triage 100% phạm vi P0/P1 của 16 màn Phase 1 và 22 impact. Các gate sản phẩm, backend và persistence đều xanh; hai finding P1 thuộc test/tooling đã được giao rõ cho Day 33 nên chưa đủ điều kiện ký G4.

## Kết quả gate

| Gate | Kết quả |
|---|---|
| Full mobile | PASS 259, intentional skip 1 |
| Mobile coverage | 79.55% lines (6451/8109) |
| Flutter analyze | PASS, 0 issue |
| Backend | PASS 18 suites, 95 tests |
| Backend coverage | 84.75% statements, 84.59% lines |
| Backend build/lint/Prisma | PASS |
| Production dependency audit | PASS, 0 vulnerability |
| Pet -> Home -> Profile Android | PASS 1/1 |
| Vet Map/List Android | PASS 2/2 |
| Health persistence Android/PostgreSQL | PASS 1/1 |
| Reminder -> Notification Android/PostgreSQL | PASS 1/1 |
| Debug APK | PASS; SHA-256 `485506A8D1AAA8C8048336B191D17E3E487817BB83EB4278A0A68B7CCF066F03` |
| 22 impact trace | 22/22 executed and mapped |

## Triage

- P0 sản phẩm: 0.
- P1 sản phẩm: 0 theo full/module/Android persistence evidence.
- P1 harness/tooling: 2, gồm `D32-HARNESS-001` và `D32-TOOL-001`; cả hai phải đóng ở Day 33 trước sign-off.
- P2 maintenance: dependency currency, stale visual failure artifacts và iOS/real-device proof gap.

## Sign-off recommendation

Đóng Day 32 vì DoD của ngày TEST/GATE PREP đã đạt: toàn bộ P0/P1 scope đã chạy và mọi defect đã triage. Mở Day 33 để sửa hai finding P1, chạy focused -> module -> full -> Android critical journeys -> visual/manual smoke, rồi mới ký G4.

Artifacts:

- [Regression matrix](../qa/phase1/day32_phase1_full_regression_matrix.md)
- [Consolidated defects](../qa/phase1/day32_phase1_consolidated_defects.md)
- [Day 31 baseline](day31_phase1_visual_responsive_accessibility_status.md)
