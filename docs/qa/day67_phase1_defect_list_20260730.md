# Day 67 - Phase 1 defect list

| ID | Severity | Status | Tóm tắt | Lane |
|---|---|---|---|---|
| D67-P1-001 | P1 | OPEN_DAY68 | P1-05 Pet List không có production entry và CTA Quay lại danh sách trả về Home | Day 68 FIX/INTEGRATION |
| D67-P2-002 | P2 | OPEN_DAY68 | P1-09 hiển thị 0 kết quả nhưng vẫn render thẻ phòng khám fallback | Day 68 FIX/INTEGRATION |
| D67-HARNESS-001 | P2 | OPEN_MAINTENANCE | Golden 320x568 gọi tap vào login CTA ngoài viewport nhưng test vẫn PASS | Day 68 hoặc test-harness maintenance |
| D67-ENV-001 | Environment | CLOSED | Redis 127.0.0.1:6379 vắng mặt làm 4 integration tests lỗi HTTP 500 | - |

## D67-P1-001 - P1-05 Pet List không có production entry và CTA Quay lại danh sách trả về Home

- Severity: P1
- Status: OPEN_DAY68
- Observed: Từ Home, pet card mở Pet Detail. Tại Pet Detail, CTA Quay lại danh sách dùng backOrGo('/pets/list') nhưng khi stack còn Home thì pop về /pets. Không có caller production nào khác mở /pets/list; route chỉ được dùng nội bộ trong Pet List/Create/Detail.
- Expected: Người dùng có production journey ổn định vào P1-05, và CTA có nhãn Quay lại danh sách phải kết thúc ở /pets/list.
- Evidence: `output-evidence/day67/d67-pet-detail-exact-apk.xml`, `output-evidence/day67/d67-p1-05-pet-list-route-exact-apk.xml`, `mobile/lib/features/pets/presentation/pet_detail_screen.dart:161`, `mobile/lib/features/pets/presentation/pet_detail_screen.dart:162`


## D67-P2-002 - P1-09 hiển thị 0 kết quả nhưng vẫn render thẻ phòng khám fallback

- Severity: P2
- Status: OPEN_DAY68
- Observed: Hierarchy của APK thật đồng thời có 0 Phòng khám, 0 KẾT QUẢ và thẻ Bệnh viện thú cưng Longkhanhpets.com.
- Expected: Bộ đếm/kết quả phải phản ánh đúng danh sách đang hiển thị hoặc fallback phải được gắn nhãn riêng, không tạo trạng thái mâu thuẫn.
- Evidence: `output-evidence/day67/d67-p1-09-vet-list-exact-apk.xml`, `output-evidence/day67/d67-p1-09-vet-list-exact-apk.png`


## D67-HARNESS-001 - Golden 320x568 gọi tap vào login CTA ngoài viewport nhưng test vẫn PASS

- Severity: P2
- Status: OPEN_MAINTENANCE
- Observed: phase1_entry_golden_test.dart phát warning tâm CTA tại y=765 ngoài viewport 568.
- Expected: Harness phải scroll CTA vào vùng hit-test hoặc tách render assertion khỏi interaction assertion.
- Evidence: `output-evidence/day67/phase1-visual-first-run.raw.txt`


## D67-ENV-001 - Redis 127.0.0.1:6379 vắng mặt làm 4 integration tests lỗi HTTP 500

- Severity: Environment
- Status: CLOSED
- Observed: Lần chạy đầu có 4 PASS/4 FAIL; backend ghi MaxRetriesPerRequestError và ECONNREFUSED Redis.
- Expected: Day 67 runtime phải có Redis test-only trước khi chạy auth flows.
- Evidence: `output-evidence/day67/phase1-android-integration-first-run.raw.txt`, `output-evidence/day67/backend.stdout.raw.txt`, `output-evidence/day67/redis-runtime.json`, `output-evidence/day67/phase1-android-integration-env-corrected-rerun.raw.txt`
- Resolution: Khởi động portable Redis test-only, xác minh PONG và rerun đúng 4 case đã fail; rerun PASS 4/4. First-failure evidence được giữ nguyên.

