# Day 66 engineering status

Day 66 đã hoàn tất lane Android Windows trên branch
`feature/day40-rescue-create-20260723` tại HEAD
`b882788d575afb46a021285b211d1cc4b7f2a3a8`.

## Exit contract

| Gate | Kết quả | Bằng chứng |
|---|---|---|
| Flutter/JDK/SDK/AVD audit | PASS | `output-evidence/day66/flutter-doctor.raw.txt`, `android-env.raw.json`, `emulator-runtime.json` |
| Debug APK build + hash | PASS | `android-build-exit.json`, `android-apk-artifact.json` |
| Install/upgrade | PASS | `adb-install.raw.txt`, `android-install-launch-result.json` |
| Cold launch/foreground | PASS | `adb-cold-start.raw.txt`, `dumpsys-activity-day66-final.raw.txt` |
| App shell/auth entry render | PASS | onboarding/register/login PNG + UI XML |
| Android logcat crash/ANR | PASS, 0 signature | `day66-runtime-proof-result.json`, `logcat-auth-db-pass.raw.txt` |
| Emulator → API health | PASS | `emulator-api-health-result.json` |
| PostgreSQL/PostGIS runtime | PASS | `postgres-runtime.json` |
| Host + emulator invalid-login smoke | PASS, 2× HTTP 401, 0× HTTP 500 | `backend-auth-smoke-summary.json`, `day66-auth-db-pass.png` |
| Source input revalidation | PASS, 186/186 | `day66-mobile-source-revalidation.json` |
| Emulator/backend/PostgreSQL teardown | PASS | ba file `*-stop-result.json` |

## Cách gỡ blocker

Blocker cũ không nằm ở app: Prisma không thể kết nối vì máy Windows không có
listener PostgreSQL tại `localhost:5432`. Day 66 đã dựng runtime user-space,
không cài service và không cần UAC:

- PostgreSQL `17.10`.
- PostGIS `3.6.2`, checksum bundle khớp file MD5 chính thức.
- Database `pawmate`, schema `public`, `29` base table sau Prisma sync.
- Script start/verify: `scripts/ci/day66/start-day66-postgres.ps1`.
- Script teardown có kiểm tra ownership trước khi dừng:
  `scripts/ci/day66/stop-day66-postgres.ps1`.

Host và emulator cùng dùng identity tổng hợp
`day66.invalid@pawmate.test`. Cả hai request đến backend thật và nhận HTTP
`401`; UI hiển thị thông báo sai thông tin đăng nhập. Không còn HTTP `500`,
không còn lỗi dependency Prisma và không có mutation dữ liệu người dùng.

## Scope and safety

- APK là `debug`, TEST_ONLY; Rescue staging flags chỉ true/true trong artifact
  này. Production vẫn false/false.
- Day 65 workbook vẫn immutable và NOT_EXECUTED; không thay đổi testcase status.
- Không sửa mobile/backend production source, iOS source, historical design,
  SRS hoặc cloud database.
- Hosted iOS compile/render và VoiceOver vẫn thuộc G4C, ngoài phạm vi Day 66.

Kết luận: `D66-EXIT = PASS`. Day 67 chưa được mở tự động.

