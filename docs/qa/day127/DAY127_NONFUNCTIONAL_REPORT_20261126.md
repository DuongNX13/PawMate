# Day 127 — Performance, Security, Privacy và Data-integrity TEST

Ngày: 26/11/2026. Trạng thái: **COMPLETE, chưa PASS** — 1 điều kiện chưa đạt (DB drift = 1), có lỗi chuyển Day 128. Không ghi production. Bằng chứng: `output-evidence/day-127/`.

## Kết quả theo điều kiện PASS

| Điều kiện | Kết quả | Bằng chứng |
|---|---|---|
| Cold start (5 lần, median ≤ 5000 ms, max ≤ 8000 ms, ngưỡng Day 75) | ĐẠT: median 2124 ms, max 2314 ms (APK profile, emulator-5554) | `cold-start.txt` |
| Bộ nhớ PSS ≤ 512 MiB | ĐẠT: 135755 KiB (~133 MiB) | `meminfo.txt` |
| Crash/ANR | 0 | `logcat-tail.txt` |
| Rò dữ liệu | 0: tin Rescue công khai chỉ có `areaLabel`, không tọa độ, không email/số điện thoại; logcat không có token của app | `privacy-rescue.txt` |
| Vượt quyền chủ sở hữu | 0: token người khác đọc/sửa/xóa pet, hồ sơ sức khỏe, nhắc lịch, ảnh pet đều 404; pet còn nguyên | `owner-probe.txt` |
| Secret | 0: gitleaks lịch sử nhánh baseline 11 kết quả đều báo nhầm (văn xuôi ledger, mã quyết định, mã file Figma, giá trị giả trong test); không file `.env`/keystore nào được track | `gitleaks-*.json` |
| DB drift = 0 | **CHƯA ĐẠT**: 1 lệch — `rescue_cases.public_location` có DEFAULT trong DB nhưng schema Prisma (kiểu `Unsupported geography`) không khai báo | `schema-drift.sql` |
| Migration sạch / rollback | ĐẠT: day108 preflight → patch → postflight PASS; rollback bị chốt an toàn chặn khi chưa bật cờ, bật cờ thì PASS; áp lại PASS, schema khớp | `migration-roundtrip.txt` |
| Production data | Không chạm | — |

## Số đo không có ngưỡng

Khung hình (`day127_frame_perf_test`, `flutter drive --profile`, cuộn 6 lượt):

| Màn | Khung | Build p50/p90/p99 | Raster p50/p90/p99 | Khung > 16,7 ms |
|---|---|---|---|---|
| Vet list | 1045 | 1,3 / 3,5 / 7,7 ms | 18,1 / 27,1 / 39,3 ms | 65,1% |
| Rescue home | 974 | 0,9 / 2,4 / 6,4 ms | 16,6 / 28,3 / 39,7 ms | 49,3% |

Thread build (Dart) tốt. Raster chậm nhưng emulator dùng GPU giả lập, nên chưa kết luận; cần đo lại trên máy thật.

## Lỗi ghi nhận (chuyển Day 128)

- D127-P2-001: audit dependency production backend: `fastify` low (bỏ qua kiểm tra header, có bản vá không đổi major), `fast-uri` moderate (có bản vá), `prisma`/`@prisma/config`/`effect` 3 high (ReDoS trong `effect`, chỉ chạy khi Prisma CLI đọc cấu hình; npm chỉ đề xuất hạ major).
- D127-P3-001: DB drift `rescue_cases.public_location` DEFAULT không có trong schema Prisma.
- D127-P3-002: patch day108 không chạy lại được khi cột đã tồn tại (không idempotent).
- D127-P3-003: transaction tạo nháp Rescue có timeout 5000 ms; khi máy tải nặng chạy 8267 ms và trả 500. Chạy lại khi máy rảnh thì 201. Rủi ro hiệu năng, chưa phải lỗi chức năng.

## Độ lệch

- Không có ngưỡng jank đã chốt; ghi số đo. Raster cần máy thật.
- Kiểm chủ sở hữu trực tiếp chỉ trên pet (tài khoản thứ hai chỉ sở hữu pet; không tạo tài khoản mới vì đăng ký ghi lên Supabase). Rescue/review/notification phủ bằng bộ test backend (606/606, gồm `day135.authorization-validation`, `rescue-media-sanitizer`, `day103.location-privacy`).
- Chỉ Android emulator; iOS không đo trong lane Windows.
- Test đo khung hình là file test mới (commit 74d3422 trên nhánh baseline, chưa push); không đổi code app.
