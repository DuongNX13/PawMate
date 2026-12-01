# W3 responsive proof matrix — proposal (2026-07-22)

Status: `DRAFT_NOT_APPROVED`  
Wave: `W3`  
Baseline: `UI-CC-2026-07-21-G4B`  
Figma file: `zPyYIN058igxtbj44G30o8`  
Target section: v0.32 responsive proof `453:10333`

This document defines a row-level interpretation of the locked W3 denominator.
It is a proposal for Product Owner review, not an approval and not an instruction
to mutate Figma. The exact rows are in
`W3_RESPONSIVE_PROOF_MATRIX_PROPOSAL.csv`.

## Why the denominator is 77

The source artifacts give two independent facts:

1. `SCREEN_INVENTORY.csv` and `FIGMA_CLONE_MAP.csv` contain exactly 56 locked
   screen/state records, each with a v0.31 clone at the canonical `390x844`
   viewport.
2. The v0.32 section currently contains exactly 15 responsive frames, inherited
   from v0.30. They are three viewports each for five representative screens:
   `P1-07`, `P1-08`, `P1-12`, `P1-16`, and `P2-01`.

The only denominator that is both exact and traceable to those locked artifacts is:

| Set | Rows | Meaning |
|---|---:|---|
| Canonical screen/state rows | 56 | Every inventory row at `390x844`; source is the v0.31 clone. |
| Responsive extra rows | 21 | Seven representative screens × `360x800`, `412x915`, `430x932`. |
| **Total W3 proof rows** | **77** | No duplicated runtime golden rows. |

The seven representative screens are `P1-01`, `P1-07`, `P1-08`, `P1-12`,
`P1-16`, `P2-01`, and `P2-12`. This choice is evidence-led: the first five
are the existing v0.30 responsive set, while `P1-01` exercises onboarding and
`P2-12` exercises the IME/chat-overflow contract named in `DESIGN.md`.
It also keeps the existing 15 frames addressable instead of discarding them.

This is not the runtime golden denominator. W8 has 71 runtime responsive goldens,
and the UI brief separately defines 12 platform primitive goldens. Those numbers
must not be added to the 77 Figma rows or counted a second time.

## Row contract

Every row contains:

- stable proof ID, kind, screen ID, and locked state/classification;
- proof viewport and (where applicable) runtime reference viewport;
- v0.31 source clone node ID and v0.32 target section ID;
- existing target frame ID when a live frame is present;
- the inventory safe-area policy;
- expected metadata/screenshot/overflow evidence;
- an explicit `status` and `PENDING_PRODUCT_OWNER` approval marker.

`EXISTING_CANDIDATE` means a live frame is present but has not passed the complete
W3 audit. `PROPOSED_MISSING` means the row is required but no target frame exists.
Neither status is `PASS`.

## Current row accounting

- Canonical rows: `0/56` target frames present in v0.32 (all 56 are proposed).
- Responsive rows: `15/21` target frames present (the inherited five × three set).
- Total: `15/77` candidate rows; `62` target frames remain missing.
- Existing responsive target IDs are preserved exactly in the CSV; no historical
  node ID is a mutation target.

## Decisions required from Product Owner

Please approve or reject each item explicitly, with a dated decision record:

1. The `56 + 21` denominator and the seven representative-screen set.
2. Canonical `390x844` as the v0.32 proof viewport for all 56 inventory rows.
3. `360x800`, `412x915`, and `430x932` as the responsive extra viewports.
4. The mapping of the existing 15 v0.30-derived frames to the 15 responsive rows.
5. The treatment of `P2-01` as `STAGED_PHASE2_FLAG_OFF` and `P2-12` as
   `DESIGN_ONLY_PHASE2`; neither may imply a production-enabled Rescue flow.
6. The W2 no-use exception in `generated/EXC-W2-STITCH-NO-USE-01.md`.

Until both the W2 exception and this matrix are approved, W3 stays
`NOT_PASS / NO_MUTATION`. A row count alone cannot unlock the font or geometry
work.

## Exit criteria after approval

Only after the approvals above may the W3 worker:

1. create the missing frames in `453:10333` and, if required by the approved
   canonical policy, append canonical frames without touching historical sections;
2. validate each write by reading node metadata and capturing a screenshot;
3. migrate all 88 unsupported font nodes to approved Be Vietnam Pro styles;
4. fix the eight recorded direct geometry violations and rerun recursive overflow,
   text-wrap, safe-area, and text-scale checks;
5. prove `77/77`, zero unsupported font families, zero overflow, and unchanged
   historical fingerprints;
6. obtain a final Product Owner sign-off.

No mutation, resize, rename, reparent, or metadata change was made while preparing
this proposal.
## Execution status — 2026-07-22

The Product Owner approved the exact 77-row matrix and seven-screen selection.
All rows are now resolved in the companion CSV with live v0.32 target IDs:
56 canonical rows, 21 responsive-extra rows, 15 pre-existing frames and 62
newly cloned frames. See `W3_MATRIX_VALIDATION_POST_WRITE_2026-07-22.txt` and
`W3_POST_WRITE_AUDIT_2026-07-22.json` for the machine checks. Stitch remains
reference-only under the approved W2 exception.
