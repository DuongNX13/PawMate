# PawMate SRS E2E Android — Bug ledger

## Tổng quan

- Product defects mở: P0=0, P1=0, P2=0 trong phạm vi đã thực thi.
- Test/harness/data defects: 9 RESOLVED.
- Spec defects: 1 OPEN_BA_REVIEW (`SRS-SPEC-001`).

| ID | Severity | Class | First failure | Root cause | Fix | Retest |
|---|---|---|---|---|---|---|
| SRS-SPEC-001 | P1 | SPEC_DEFECT | Requirement extraction P1-02 | Nhãn Password/Quên mật khẩu link lệch cấu trúc trong workbook | Không sửa app theo dòng lỗi; giữ chờ BA/Product sửa SRS | N/A |
| E2E-TEST-001 | P1 | TEST_DEFECT | Vet/Rescue device first batch | Current Flutter integration lane không expose screenshot plugin | Bắt riêng `MissingPluginException`; business assertions vẫn bắt buộc | Vet/Rescue/Vet List PASS |
| E2E-TEST-002 | P1 | TEST_DEFECT | Adoption full first–fifth failures | Lazy viewport, async response và Android IME callback không deterministic | Explicit scroll, state wait, onChanged, API poll, composer oracle | Adoption PASS |
| E2E-TEST-003 | P1 | TEST_DEFECT | Health–Preferences first run | Health Hub section chưa materialize trước finder | `dragUntilVisible` | PASS |
| E2E-TEST-004 | P1 | TEST_DEFECT | First teardown | API delete là soft-delete; dependent E2E rows vẫn tồn tại | Cleanup fail-closed theo synthetic user + run time + prefix; hard-delete test-only rows | Cleanup PASS; teardown drift=0 |
| E2E-TEST-005 | P1 | TEST_DEFECT | Day40 profile run | Oracle hard-code Day39, không đọc create flag | Oracle dựa trên `PAWMATE_RESCUE_BROWSE_ENABLED` và `PAWMATE_RESCUE_CREATE_ENABLED` | 59/59 PASS |
| E2E-GEN-001 | P1 | TEST_DEFECT | Generator first run / matrix review | Duplicate key và planned exit criteria khởi tạo sai | Tách `index`/`numeric_rule`; planned criteria false/null | Regeneration PASS |
| E2E-HARNESS-001 | P1 | DATA_OR_ENV | Android lane first run | Debug/release signature mismatch; timezone setprop bị chặn | Uninstall có kiểm soát; alarm timezone command; verify state | Runtime/cold-start PASS |
| E2E-HARNESS-002 | P1 | DATA_OR_ENV | Integration runner first runs | PowerShell native stderr semantics | Launcher tắt native stderr escalation, giữ `$LASTEXITCODE` | 11/11 device tests PASS |
| E2E-HARNESS-003 | P1 | DATA_OR_ENV | PostgreSQL opt-in first run: radius rỗng, recent cursor trùng, distance cursor rỗng | Persistent Day 66 database chỉ được preflight bằng số bảng; `rescue_cases.lost_at` là timestamp không timezone, `public_location` không generated và thiếu bốn index Day 35 | Khóa full backup; local-only reconcile từ chối non-loopback/non-empty Rescue; Prisma dùng `@db.Timestamptz(3)`; start lane kiểm tra type/generated/index trước backend | Focused Rescue Read 5/5; Rescue opt-in 8/8; Day 70 DB 2/2; exact release cold-start PASS; DB drift=0 và teardown PASS |

Các raw first-failure được giữ tại `output-evidence/srs-e2e-android-20260803/first-failure` và `output-evidence/srs-e2e-android-20260803/preflight`; không bị ghi đè bởi retest.
