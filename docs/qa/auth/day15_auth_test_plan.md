# Day 15 - Auth Feature Test Plan

## 1. Muc tieu va pham vi

Day 15 kiem thu doc lap cum `P1-01 Onboarding` den `P1-04 OTP
Verification`. Ngay nay khong sua production code va khong mo feature Pet.

Source of truth:

- SRS Phase 1 v1.0 va `Impact_Matrix`.
- Roadmap Day 15 tai `docs/management/pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md`.
- Build Day 13-14 va Figma v0.27 cho visual reference.
- API contract va implementation Auth hien tai.

## 2. Chien luoc kiem thu

Thu tu thuc thi:

1. Focused widget/unit test cho Onboarding, Login, Register, OTP va router.
2. Acceptance probe rieng cho session restore, session expiry va protected route.
3. Backend Auth/API integration.
4. Visual golden, screenshot proof va accessibility.
5. Full mobile/backend regression, analyze, build va lint.
6. Android emulator smoke voi APK dung local API PostgreSQL-backed.

Priority:

- `P0`: mat session, vao duoc route bao ve khi chua dang nhap, hoac khong the
  hoan thanh happy path Auth.
- `P1`: validation, negative/error/loading, recovery, visual va accessibility
  anh huong truc tiep den kha nang su dung.

Danh sach chi tiet va ket qua tung case nam tai
`day15_auth_test_matrix.csv`. Ma tran co `42/42` testcase da duoc chay.

## 3. Moi truong va build identity

- Flutter debug APK: `mobile/build/app/outputs/flutter-apk/app-debug.apk`.
- API tren emulator: `http://10.0.2.2:3000`.
- Backend proof: real `buildApp` + Prisma + portable PostgreSQL/PostGIS.
- Android: `PawMate_AVD`, `emulator-5554`, API 36, 1080x2400.
- Git baseline: `4910aa0e9b811b05361650c8d3ea193ca70a0b7d`.
- APK SHA-256:
  `23A526C4F615961EBD1ED4273583409B84151760A8BAB30AD7FFDA8E69D83F36`.
- Worktree dang dirty; HEAD chi la baseline. QA manifest ghi ro danh tinh
  workspace de khong danh dong build nay voi commit sach.

## 4. Entry va exit criteria

Entry criteria:

- Day 14 PASS.
- Register -> OTP da co emulator proof voi HTTP 201.
- Mobile/backend focused tests co the chay lap lai.

Exit criteria Day 15:

- 100% testcase P0/P1 duoc execute.
- Moi defect co severity, repro, evidence va owner.
- Baseline regression va toolchain gate co ket qua ro rang.
- P0/P1 duoc phep con mo; viec sua va dong gate thuoc Day 16.

## 5. Stop condition

Day 15 dung o ket qua `TEST COMPLETE / GATE FAIL` neu con P0. Khong bat dau
Pet domain va khong ghi PASS cho Auth gate cho den khi Day 16 retest thanh cong.
