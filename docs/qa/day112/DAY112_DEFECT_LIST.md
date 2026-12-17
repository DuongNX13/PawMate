# Day 112 — Defect list

## Product defects

No open Day112 product defect was found. Open P0/P1 = `0/0`; authorization,
privacy and data-loss defects = `0`.

## Harness and environment incidents

| ID | Classification | Incident | Resolution/status |
|---|---|---|---|
| D112-HARNESS-001 | TEST_DEFECT | Initial focused wrappers used evidence paths relative to `mobile`/`backend`. | Corrected to absolute paths; failed attempt retained and excluded. |
| D112-HARNESS-002 | ENVIRONMENT | Host desktop device preflight could not build because Windows Developer Mode/symlink support was unavailable. | Android API 35 is the authoritative device proof; host failure retained. |
| D112-HARNESS-003 | TEST_DEFECT | First Android build found a duplicate entry in generated `kernel_blob.bin.jar`. | Generated cache artifact was quarantined; one correction passed 4/4. |
| D112-HARNESS-004 | TEST_DEFECT | A dedicated post-suite golden replay hit the Flutter native-assets hook path-with-spaces failure twice. | Retry branch stopped. The same canonical goldens had already passed in fresh focused 180/180 and full 890/890 suites. |

The full mobile run contains one pre-existing live-backend skip; the full
backend run contains ten guarded test-database skips. Neither is relabeled as
PASS. A pre-existing off-screen tap warning in an unrelated Day91 test is also
outside the Day112 defect denominator.

