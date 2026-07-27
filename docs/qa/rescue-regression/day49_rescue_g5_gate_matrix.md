# Day 49 — Rescue G5 gate matrix

Ngày: 2026-07-27

| Gate | Scope / oracle | Evidence | Kết quả |
|---|---|---|---|
| G5-01 | P2-01 Rescue Home list/filter/pagination/states | Rescue feature/provider/router tests | PASS |
| G5-02 | P2-02/03 create/info/draft/media/location | Rescue create tests + canonical goldens | PASS |
| G5-03 | P2-04 detail owner/viewer/deleted/privacy | Detail tests + 390 golden | PASS |
| G5-04 | P2-05 map permission/offline/marker-sheet/privacy | Day 44 suite + 390 golden | PASS |
| G5-05 | P2-06 comment send/media/retry/closed-case | Day 45 suite + 390/error goldens | PASS |
| G5-06 | P2-07 status owner-only/concurrency/sync | Day 46–48 tests + Android API34 | PASS |
| G5-07 | P2-08 discussion/reply/media/order/read-only | Day 46 suite + 390 golden | PASS |
| G5-08 | Deep links and production fail-closed | Router + default/staging profile tests | PASS |
| G5-09 | Responsive/accessibility safety | 320/360/390/430, text scale 1.0/1.3; semantics/privacy | PASS |
| G5-10 | Rescue mobile focus | 83 tests | PASS |
| G5-11 | Rescue backend focus | 153 pass, 8 configured DB skips | PASS_WITH_CONFIGURED_SKIPS |
| G5-12 | Full mobile regression | 492 pass, 1 intentional skip | PASS |
| G5-13 | Full backend regression | 239 pass, 8 configured DB skips | PASS_WITH_CONFIGURED_SKIPS |
| G5-14 | Migration/data persistence | Exact schema/SQL hashes match Day 36/38 cloud chain | PASS_BY_UNCHANGED_ARTIFACT_CHAIN |
| G5-15 | Analyze/build/lint | Flutter analyze + backend build/lint | PASS |
| G5-16 | Android artifact provenance | Day 48 post-instrumentation APK hash/render unchanged | PASS |
| G5-17 | Protected path integrity | W0 baseline + exact approved cumulative owner delta | PASS |
| G5-18 | Defect threshold | P0 open `0`; P1 open `0` | PASS |

## Trace conclusion

P2-01 đến P2-08 đều có code, test và evidence. Owner/viewer, offline/error,
permission, stale/concurrency, location privacy, media, deep-link và visual
states đều có oracle xác định. Không dùng configured skip như observed pass.

## G5 recommendation

`PASS / SIGN G5`. Production activation không nằm trong gate này; hai Rescue
flags tiếp tục fail-closed `false/false`.
