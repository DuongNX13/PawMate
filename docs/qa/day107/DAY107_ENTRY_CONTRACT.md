# Day 107 — Rescue Full Regression / Gate R0 entry contract

Ngày mở: 17/09/2026. Phụ thuộc bắt buộc: `D106-EXIT-20260917 = PASS`.

## Phạm vi bất biến

- Canonical: `P2-01..P2-08`.
- Detail/interaction: `DT-04`, `DT-05`, `DT-08`, `DT-09`.
- Contextual state có owner Rescue: `ST-01`, `ST-02`, `ST-03`, `ST-05`,
  `ST-11`, `ST-12`, `ST-13`, `ST-15`, `ST-16`, `ST-18`, `ST-22`,
  `ST-23`, `UX-25`, `UX-26`, `UX-28`.
- Anchor/navigation visual audit phải dùng checkpoint Android còn active; ảnh
  launcher sau teardown không phải UI proof.
- Migration/data cleanup chỉ đọc hoặc dùng test fixture. Cấm production write.
- Production flags giữ `rescueBrowse=false`, `rescueCreate=false`.

## Bằng chứng bắt buộc

1. Full + focused Flutter tests, Flutter analyze, Rescue visual goldens.
2. Full + focused backend tests, lint, build và Prisma validation.
3. Bốn tổ hợp compile-time Rescue flags; off/create-only phải fail closed.
4. Traceability 12/12 surface và 15/15 contextual state, mỗi row có test/oracle.
5. API 35: exact production APK hash/install/cold launch; deterministic Rescue
   journey; 320x568/text 2.0; active captures collapsed/expanded/selected/detail.
6. Crash/ANR/platform-channel scan, privacy/secret scan, source delta và cleanup.
7. Evidence-backed sign-off: Product contract, Privacy, Backend, Mobile và QA.

## Điều kiện đóng R0-RESCUE

- 12/12 surfaces và 15/15 states PASS; không row `NOT_RUN`/`INCONCLUSIVE`.
- P0/P1 Rescue mở bằng 0, privacy leak và owner bypass bằng 0.
- Full/focused gates và năm sign-off PASS.
- Active screenshot thuộc package PawMate và được review trực quan; bottom nav
  dùng đúng component, thứ tự năm tab và asset Rescue repository-owned.
- Production source delta bằng 0, flags vẫn false/false, cleanup/provenance PASS.
- Không suy diễn hardware GPS, iOS/VoiceOver, live PostgreSQL hoặc production
  rollout từ test fixture/emulator.

