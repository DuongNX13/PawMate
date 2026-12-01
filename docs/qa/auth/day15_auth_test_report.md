# Day 15 - Auth Feature Test Report

## Verdict

`TEST COMPLETE / GATE FAIL`.

Day 15 da execute `42/42` testcase P0/P1 (`100%`). Ket qua:

- P0: `11 PASS`, `3 FAIL`.
- P1: `28 PASS`, `0 FAIL`.
- Tong: `39 PASS`, `3 FAIL`.
- Ba failure quy ve hai defect P0: `D15-AUTH-001` va `D15-AUTH-002`.

Day 15 dat DoD cua ngay TEST vi toan bo case da chay va moi defect co severity,
repro, evidence, owner. Auth gate chua dat; Day 16 phai dong hai P0 truoc khi mo
Pet domain.

## Ket qua theo lop test

| Gate | Ket qua | Evidence |
|---|---:|---|
| Mobile Auth functional | PASS `40/40` | `temp/proof/day15_20260714/day15-mobile-auth-functional.log` |
| Test moi Day 15 | PASS `20/20` | `temp/proof/day15_20260714/day15-new-tests.log` |
| Route/session acceptance probe | FAIL `0/3` | `temp/proof/day15_20260714/day15-route-guard-probe.log` |
| Backend Auth/API integration | PASS `6 suites / 38 tests` | `temp/proof/day15_20260714/day15-backend-auth-integration.log` |
| Visual/accessibility | PASS `23/23` | `temp/proof/day15_20260714/day15-mobile-visual-accessibility.log` |
| Full mobile regression | PASS `156/156` | `temp/proof/day15_20260714/day15-full-mobile.log` |
| Full backend regression | PASS `16 suites / 81 tests` | `temp/proof/day15_20260714/day15-full-backend.log` |
| Flutter analyze | PASS `0 issue` | `temp/proof/day15_20260714/day15-full-analyze.log` |
| Backend build | PASS | `temp/proof/day15_20260714/day15-backend-build.log` |
| Backend lint | PASS | `temp/proof/day15_20260714/day15-backend-lint.log` |
| Android emulator smoke | PASS | `temp/proof/day15_20260714/emulator/` |

Luu y: diagnostic probe nam ngoai default test suite de ghi lai acceptance gap
ma khong lam bien dang baseline. Vi vay `156/156` regression xanh khong phu dinh
ba failure cua probe.

## Coverage

- Mobile Auth/Onboarding/Router line coverage cua focused run:
  `762/1040 = 73.27%`.
- Backend full coverage: statements `84.11%`, branches `64.04%`, functions
  `87.50%`, lines `83.95%`.
- Coverage khong thay the acceptance gate; hai P0 deu nam trong behavior chua
  duoc default suite bat truoc Day 15.

## Android runtime proof

- Device: `PawMate_AVD`, `emulator-5554`, Android API 36, 1080x2400.
- Clean install mo dung Onboarding.
- `Bỏ qua và đăng nhập` mo dung Login.
- APK SHA-256:
  `23A526C4F615961EBD1ED4273583409B84151760A8BAB30AD7FFDA8E69D83F36`.
- Evidence:
  - `temp/proof/day15_20260714/emulator/day15-onboarding.png`
  - `temp/proof/day15_20260714/emulator/day15-onboarding.xml`
  - `temp/proof/day15_20260714/emulator/day15-login.png`
  - `temp/proof/day15_20260714/emulator/day15-login.xml`

## Build identity

- Git baseline: `4910aa0e9b811b05361650c8d3ea193ca70a0b7d`.
- Worktree dirty; HEAD khong dai dien rieng cho build Day 15.
- QA manifest ghi them worktree status hash va APK hash de truy vet dung
  workspace da test.

## Sign-off

- Day 15 execution: `COMPLETE WITH 2 OPEN P0 DEFECTS`.
- Release/Auth gate: `FAIL`.
- Next owner: Day 16 Auth Fix, Verify va Integration.
- Stop condition: khong bat dau Day 17/Pet truoc khi P0=0 va Auth integration
  retest pass.
