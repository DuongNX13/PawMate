# Day 59 Preferences/privacy defect ledger

| Severity | Open | Closed |
|---|---:|---:|
| P0 | 0 | 0 |
| P1 | 0 | 0 |
| P2 | 0 | 2 |

Closed during implementation:

- `D59-P2-001`: synchronous payload validation escaped `.rejects`; update
  methods were made async and validation order now reports the canonical first
  field.
- `D59-P2-002`: Riverpod internal `copyWithPrevious` produced analyzer
  warnings; replaced with public `AsyncValue` plus explicit `lastSuccessful`
  recovery state.

Environment-only observations are recorded in D59 exit and are not product
defects.
