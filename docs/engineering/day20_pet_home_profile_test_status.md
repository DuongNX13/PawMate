# Day 20 - Pet/Home/Profile Feature Test

## Verdict

**PASS.** Day 20 hoàn tất kiểm thử độc lập P1-05 Pet List, P1-06 Pet Form, P1-07 Home và P1-16 Profile theo luồng TEST của roadmap. Tất cả P0/P1 trong ma trận đều có kết quả và evidence; không phát hiện defect sản phẩm P0/P1. Day 21 vẫn là owner của mọi thay đổi FIX/INTEGRATION tiếp theo và G3A.

## Source of truth

| Scope | Source | Evidence |
|---|---|---|
| Test day scope | Roadmap Day 20 và execution ledger | [Day 20 plan](../qa/pet-home-profile/day20_pet_home_profile_test_plan.md), [ledger](../management/pawmate_execution_ledger_v1_1_2026-07-13.md) |
| Requirements | Phase 1 SRS v1.0, sheets `05_Pet_List`, `06_Pet_Form`, `07_Home_Screen`, `16_Profile`, `State_Coverage`, `Impact_Matrix` | [SRS workbook](../product/srs_v027_08-07-2026_impact_matrix/PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx), SHA-256 `51F155D33E557999FB623B359E4F8247CE1B4393BDA1B3BB6CBC58D715258555` |
| State/permission/data contract | Selected-pet, session revision, owner scope and pet profile rules | [State/navigation contract](../architecture/pawmate_state_navigation_permission_v1.md), [pet data contract](../architecture/pet_profile_data_contract.md) |
| Traceability | Atomic Day 20 cases | [traceable matrix](../qa/pet-home-profile/day20_pet_home_profile_test_matrix.md) |

## Verification

| Gate | Result | Evidence |
|---|---:|---|
| Focused Flutter Pet/Home/Profile/router | `58/58 PASS` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-150828-c5dbc5b0.raw.txt` |
| Golden regression | `7/7 PASS`, 390x844 baseline | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-150850-7927d2d7.raw.txt` |
| Full mobile regression | `226 PASS`, `1 intentional skip`, `0 fail` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-150926-1f747ed6.raw.txt` |
| Flutter analyze | `0 issues` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-154136-e3bc2b95.raw.txt` |
| Mobile coverage | `5879/7697 = 76.38%` | `mobile/coverage/lcov.info` |
| Pet API focused | `2 suites, 10/10 PASS` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-150902-2a9ec0d3.raw.txt` |
| Backend regression | `17 suites, 92/92 PASS` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-151028-78cc32f0.raw.txt` |
| Backend build/lint | `PASS/PASS` | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-151107-419c4831.raw.txt`, `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-151112-2f7bc3f7.raw.txt` |
| Dependency audit | Production (`--omit=dev`) `0 vulnerabilities`; dev audit has 5 known vulnerabilities and was not auto-fixed in TEST | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-153704-61bdee13.raw.txt`, `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-151130-744c183e.raw.txt` |
| Android journey | `1/1 PASS`; Android 14/API 34, 1080x2400; debug APK build/install PASS; List -> Form -> save -> Home -> Profile; cleanup confirmed | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-154211-cc89caea.raw.txt`, [device evidence](../../temp/proof/day20_20260716/day20_device_evidence.txt) |
| Android runtime stability | No `FATAL EXCEPTION`, `ANR`, `AndroidRuntime` or unhandled filter hit in final logcat window | `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260716-154400-99b63678.raw.txt` |

## Defects and test-environment findings

- Product defects: `P0=0`, `P1=0`; [defect ledger](../qa/pet-home-profile/day20_pet_home_profile_defects.md) is closed with no product defect.
- `ENV-D20-001`: first device run hit the Flutter `stretch_effect.frag` shader asset in the test harness. Resolved by disabling overscroll in the integration test app shell.
- `ENV-D20-002`: first save attempt used the default `authenticatedDioProvider` instead of the workspace API. Resolved by overriding that provider in the integration harness. No feature source was changed.

## Scope notes and handoff

- The only code artifact added for Day 20 is `mobile/integration_test/day20_pet_home_profile_test.dart`; it is test-only and exercises the real backend with a seeded QA account, then deletes its unique pet.
- `/adoption`, `/profile/controls` and `/profile/privacy` remain contracted route shells; their persistence is intentionally owned by later roadmap days.
- Android background/resume was not claimed as a standalone launcher test because the debug integration APK has no launcher activity. The live integration launch had no fatal/ANR/unhandled logcat; offline/retry is covered at the widget/provider layer and remains a release-device follow-up.
- The three Knowledge Vault checklist files required by the global rule are absent on this machine. Day 20 was compensated with source traceability, focused/full tests, golden, analyze, coverage, backend build/lint/audit, APK build/install, emulator E2E and logcat evidence; this is a process gap, not a product blocker.
- Next owner: Day 21 FIX/VERIFY/INTEGRATION and G3A. Do not start feature work under this TEST result retroactively.

Machine-readable evidence: [day20_qa.json](../../temp/proof/day20_20260716/day20_qa.json).
