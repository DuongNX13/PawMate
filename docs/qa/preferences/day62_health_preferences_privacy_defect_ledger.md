# Day 62 Health/Preferences/Privacy defect ledger

| Severity | Open | Closed |
|---|---:|---:|
| P0 | 0 | 0 |
| P1 | 0 | 0 |
| P2 | 0 | 0 |
| Test infrastructure | 0 | 2 |

Closed test-infrastructure findings:

- `D62-TST-001`: direct-read AsyncNotifier signed-out test bị dispose khi đang
  loading. Sửa harness bằng active subscription; auth 401 và zero source-call
  PASS, không đổi production.
- `D62-TST-002`: PowerShell coi Jest stderr summary là native error. Rerun bằng
  wrapper giữ native exit code; 4/4 suite, 61/61 test, exit 0.

Không có defect sản phẩm mở. Mọi case P0/P1 trong denominator 28 đã chạy PASS.
