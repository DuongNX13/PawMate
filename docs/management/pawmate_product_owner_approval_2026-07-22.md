# PawMate Product Owner approval record — 2026-07-22

- Approval timestamp: `2026-07-22T16:41:12+07:00`
- Approver: `User / Product Owner (explicit Codex-thread confirmation)`
- Baseline: `UI-CC-2026-07-21-G4B`
- Evidence source: the user's explicit approval message in the active Codex task.

## Approved decisions

| Scope | Decision | Approved value |
|---|---|---|
| G5A | Four product decisions | `APPROVE_ALL_4` using the current Day 38 decision record verbatim |
| W2 | Stitch no-use exception | `APPROVE_NO_USE_EXCEPTION`; Stitch remains reference-only and W2 does not become PASS |
| W3 | Responsive proof matrix | `APPROVE_77_ROWS_AND_7_SCREENS`; use the exact versioned proposal and its seven-screen selection |
| W3 | Source allowlist | `APPROVE`; mutation is limited to new v0.31/v0.32 sections and approved proof artifacts |
| SRS | Workbook adoption | `ADOPT_V1.1`; the already QA-passed Phase 1/2 v1.1 workbooks become the adopted baseline |
| Accessibility | VoiceOver disposition | `G4C`; seven real-device VoiceOver journeys are removed from the G4B denominator and tracked as a separate optional gate |

## G5A semantics accepted

- `G5A-DEC-AUTH-01`: public Rescue read with optional bearer; writes/discussion require authentication and owner permissions.
- `G5A-DEC-PRIVACY-01`: deterministic `0.003°` public cell; `500 m` is the policy uncertainty bound, not minimum displacement; canonical dateline seam is `-180`.
- `G5A-DEC-CONTACT-01`: no public `contactChannel`, private contact, or public contact CTA in the current contract.
- `G5A-DEC-OUTBOX-01`: producer-only atomic events; no claim of consumer, delivery, retry, or acknowledgement behavior.

## Conditions

- Historical Figma nodes remain immutable.
- W2 remains `NOT_PASS_WITH_APPROVED_EXCEPTION`, not `PASS`.
- W3 must still prove 77/77 rows, zero unsupported fonts, zero geometry/overflow violations, and unchanged historical fingerprints.
- G4B may only be signed after W3, W7 post-change iOS, W8 traceability/accessibility, and W9 reconciliation pass. VoiceOver journeys are tracked under G4C.
- Day 39 remains closed until SRS adoption, G5A, and G4B are all PASS.
