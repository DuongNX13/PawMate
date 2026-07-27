# Day 49 — Rescue Full Regression và G5 Sign-off

Ngày: 2026-07-27

Kết luận: **PASS — G5 SIGNED**

## Fresh regression

| Lớp | Kết quả | Raw evidence |
|---|---|---|
| Rescue mobile + canonical/representative visuals | `83 PASS` | `codex-rtk-safe-20260727-161254-789e897c.raw.txt` |
| Rescue backend | `153 PASS / 8 configured skips` | `codex-rtk-safe-20260727-161328-03b45d38.raw.txt` |
| Full mobile | `492 PASS / 1 intentional skip` | `codex-rtk-safe-20260727-161348-faac8da4.raw.txt` |
| Full backend | `239 PASS / 8 configured skips` | `codex-rtk-safe-20260727-161427-fa3119e9.raw.txt` |
| Default false/false + staging true/true profile | `2/2 PASS` | `codex-rtk-safe-20260727-161538-00bd4ac7.raw.txt` |
| Flutter analyze | PASS, 0 issue | `codex-rtk-safe-20260727-161558-c49db147.raw.txt` |
| Backend build/lint | PASS | `codex-rtk-safe-20260727-161558-bbefade2.raw.txt` |

## Persistence and Android

- Prisma schema và hai Day 36 Rescue SQL artifacts giữ nguyên exact SHA-256;
  Day 49 persistence verdict:
  `PASS_BY_UNCHANGED_ARTIFACT_CHAIN`.
- Không chạy cloud write hoặc giả nhận 8 local DB skips là pass.
- Day 48 API34 journey `1/1 PASS`; post-instrumentation APK vẫn đúng
  `205393665` bytes và SHA-256
  `D3CBBD76AFBF23836FF84264B3392740E84A3D54C74DBBD100939CA6280E6744`.
- Canonical Android render hash:
  `D7294D305415E9584E97F85B9746C7ECA97BD50F648D85F9B93467DCC5EF9419`.
- Protected gate giữ đúng `53` cumulative paths (`38 added / 15 modified`),
  không path mới ở Day 49 và không rebaseline W0.

## Sign-off

P2-01..P2-08 có code-test-evidence đầy đủ; P0/P1 mở `0/0`; G5A backend,
G5B core và interaction gate đều PASS. G5 được ký ở trạng thái
`PASS / SIGNED`, cho phép mở Day 50 Adoption listing/request API.

Production Rescue flags vẫn `false/false`; việc kích hoạt production không
được suy diễn từ G5.
