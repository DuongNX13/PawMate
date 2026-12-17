# Day 70 — D69-P1-001 closure

## Kết luận

`D69-P1-001` được **CLOSED / VERIFIED** trong Day 70. Năm testcase từng fail
ở Day 69 đã PASS 5/5 trên đúng APK Day 70; backend log không còn `P2028`,
database xác nhận Rescue case, Adoption request và Adoption chat thread đều
được tạo/đọc đúng.

Day 69 vẫn giữ nguyên trạng thái lịch sử `COMPLETE / RELEASE GATE FAIL`.
Kết quả PASS chỉ thuộc lane sửa và retest Day 70.

## Root cause và bản sửa

- Runtime đã truyền `DATABASE_URL` dùng `127.0.0.1`, nhưng loader cũ nạp
  `.env.local` với `override:true`, làm giá trị hiệu lực trở lại `localhost`.
- Trên máy Windows này, `localhost` thử `::1` trước trong khi PostgreSQL chỉ
  listen tại `127.0.0.1:5432`. Cold connection mất khoảng 2,06–2,25 giây,
  vượt Prisma interactive transaction `maxWait=2000 ms` và phát sinh `P2028`.
- Bản sửa tại `backend/src/config/env.ts` khóa precedence thành:
  `process/runtime env > .env.local > .env`.
- Không tăng `maxWait`, không sửa Prisma client/repository/schema/migration và
  không đổi mobile source. Vì vậy bản sửa xử lý đúng nguồn gây lỗi thay vì che
  lỗi bằng timeout lớn hơn.

## Retest năm ca lỗi

| Testcase | Hành vi | Kết quả | Bằng chứng chính |
| --- | --- | --- | --- |
| `TC-IMP-023-P` | Rescue Home đồng bộ list/map count | PASS | `day70-rescue-home-fixed-exact.png/.xml` |
| `TC-IMP-025-P` | Rescue card mở đúng detail | PASS | `day70-rescue-detail-fixed-exact.png/.xml` |
| `TC-IMP-026-P` | Map preview/location hiển thị case | PASS | `day70-rescue-map-fixed-exact.png/.xml` |
| `TC-IMP-042-P` | Gửi Adoption request | PASS | `day70-adoption-submit-success-exact.png/.xml` |
| `TC-IMP-043-P` | Chat chỉ mở sau request thành công | PASS | `day70-adoption-chat-fixed-exact.png/.xml` |

Máy chạy là `emulator-5554`, Android API 35, x86_64. APK:

- Path: `output-evidence/day70/pawmate-day70-phase2-fixed-android-test-debug.apk`
- Bytes: `234399599`
- SHA-256:
  `522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e`

Hash APK trùng build Day 68/69 vì Day 70 không đổi mobile source/config; artifact
Day 70 vẫn được build lại, cài sạch và nhận diện bằng path/hash nêu trên.

## Database và error proof

- Rescue fixture: `1/1`.
- Adoption request: `1`; commitment accepted.
- Adoption chat thread: `1`, gắn đúng request.
- Synthetic pet phục vụ Home card: `1/1`.
- Backend post-fix scan: `0` dấu vết `P2028` hoặc
  `Unable to start a transaction`.
- Device serious-error scan: `0` dấu vết `FATAL EXCEPTION`,
  `Process: com.pawmate`, `E/flutter`, `P2028`.

Nguồn máy đọc được:

- `output-evidence/day70/day70-device-database-proof.json`
- `output-evidence/day70/day70-backend-p2028-scan.json`
- `output-evidence/day70/day70-device-error-scan.json`
- `output-evidence/day70/day70-five-case-retest-results.json`

## Allowlist và regression

- Backend source drift so với Day 70 entry: chỉ
  `backend/src/config/env.ts`.
- `backend/src/infrastructure/prisma.ts` không đổi.
- Mobile freeze Day 69: `186/186` không đổi.
- Env regression: `7/7` PASS.
- Real PostgreSQL transaction regression: `2/2` PASS.
- Full backend: `344` PASS, `10` opt-in/configured skip.
- Backend lint/build/audit: PASS; audit `0` vulnerability.
- Phase 2 focused mobile: `202/202` PASS.
- Full mobile: `652` PASS, `1` intentional baseline skip.
- Flutter analyze: `0` issue.
- Mobile line coverage: `84.46%` (`12910/15286`).
- Android debug APK build: PASS.
- Synthetic fixture cleanup: PASS; các count sau cleanup đều bằng `0`.
- Runtime teardown: PASS; port `3000/5432/6379` dừng và emulator đã thoát.
- Evidence manifest: `85/85` hash validation PASS, `0` secret finding.

## Trạng thái defect

- P0 mở: `0`
- P1 mở: `0`
- Data loss quan sát được: `0`
- Permission leak quan sát được: `0`
- Partial Adoption request quan sát được: `0`
- `D69-P1-001`: **CLOSED / VERIFIED BY DAY 70**
