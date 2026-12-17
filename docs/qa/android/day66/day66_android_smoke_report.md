# Day 66 — Android build/install/launch/auth smoke

Ngày thực thi: 2026-07-30 (Asia/Bangkok)  
Lane: Windows Android; AVD `PawMate_API_35`; APK TEST_ONLY với staging flags
`rescueBrowse=true`, `rescueCreate=true`. Production flags vẫn `false/false`.

## Kết quả

- Toolchain/AVD audit: PASS — Flutter 3.41.6 stable, Dart 3.11.4, JDK 17,
  Gradle 9.1.0, Android API 35/x86_64.
- Build: PASS — APK `196036723` bytes,
  SHA-256 `5ad69d502538a935b325f6330b142cbd85f69d8d9fab62c755a5745a5a125c82`.
- `adb install -r -t`: PASS.
- Cold start/foreground: PASS, `MainActivity`, logcat fatal/ANR = `0`.
- UI shell: PASS — onboarding, register và login đều có PNG/UI hierarchy.
- API transport: PASS — emulator gọi `http://10.0.2.2:3000/health` nhận HTTP
  `200` và `{"status":"ok"}`.
- Persistent backend dependency: PASS — PostgreSQL 17.10 + PostGIS 3.6.2 chạy
  user-space tại `127.0.0.1:5432`; Prisma schema có `29` public base table.
- Auth smoke: PASS — một request từ host và một request từ emulator đều đến
  `POST /auth/login`, cùng nhận HTTP `401`; HTTP `500` = `0`.
- Mobile result: PASS — UI hiển thị “Email hoặc mật khẩu không đúng”; không còn
  generic system error.
- Teardown: PASS — emulator, backend và PostgreSQL portable đều dừng sạch.

## Artifact pointers

- Environment/runtime:
  `docs/qa/android/day66/day66_android_environment_manifest.json`
- Install/launch: `output-evidence/day66/android-install-launch-result.json`
- PostgreSQL/PostGIS: `output-evidence/day66/postgres-runtime.json`
- Auth contract: `output-evidence/day66/backend-auth-smoke-summary.json`
- Auth UI: `output-evidence/day66/day66-auth-db-pass.png`,
  `output-evidence/day66/day66-auth-db-pass.xml`
- Runtime/logcat: `output-evidence/day66/day66-runtime-proof-result.json`,
  `output-evidence/day66/logcat-auth-db-pass.raw.txt`
- Teardown: `emulator-stop-result.json`, `backend-stop-result.json`,
  `postgres-stop-result.json`
- Source immutability: `day66-mobile-source-revalidation.json`
- Frozen Day 65 workbook SHA:
  `dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86`

## Gate decision

`PASS`: blocker PostgreSQL cục bộ đã được gỡ bằng runtime portable có hash,
Prisma schema đã sync và auth contract đã được chứng minh từ cả host lẫn
emulator. iOS/VoiceOver vẫn thuộc G4C và không được claim trong lane này.
Day 67 chưa được mở từ báo cáo này.

