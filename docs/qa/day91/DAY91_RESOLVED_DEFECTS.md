# Day 91 — Resolved defects

| ID | Severity | Finding | Resolution | Status |
|---|---|---|---|---|
| D91-P1-001 | P1 | Direct/deep link edit của pet đã xóa mở form trống | Resolve pet trước khi render editor; loading/not-found fail closed; RED/GREEN retained | RESOLVED |
| D91-HARNESS-001 | P1 | Android integration build fail `parent is null` trên path có khoảng trắng | Build target qua temporary `P:` subst, drive prebuilt APK trong cùng mapping, verify rollback | RESOLVED |

Open P0/P1: `0`.
