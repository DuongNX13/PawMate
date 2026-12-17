# W3 Figma change audit — P1-01 without progress rails

Baseline: `UI-CC-2026-07-21-G4B`  
Change control: `UI031-CHANGE-W8-P1-01-NO-RAILS-02`  
Figma file: `zPyYIN058igxtbj44G30o8`  
Verdict: `P1-01 DELTA PASS / W3 REMAINS FAIL-CLOSED`

## Approved edit

The Product Owner requested removal of the three progress rails from P1-01.
Only editable v0.31 frame `453:7378` was changed. Clean hero image node
`459:11570` now renders without rails; the photo picker remains a separate 56px
circle `459:11571` with Material icon `459:11572`. The former image node
`453:7383` is hidden, not deleted, and is the rollback point.

No v0.27, v0.28, v0.29, or v0.30 node was renamed, moved, reparented, or edited.
The v0.32 section has no P1-01 proof frame, so this approved correction does not
change the responsive denominator from `15/77`.

## Visual result

- Three progress rails: absent.
- Hero image: preserved.
- Photo picker: preserved as a real editable control.
- Rounded content transition, title, description, and all three fields: present.
- Screenshot: `output-evidence/ui-v031/UI-CC-2026-07-21-G4B/W3/live-audit-2026-07-22/p1-01-onboarding-no-progress-rails.png`.
- Screenshot SHA-256: `4399C79C0E60384B3D8B2A47187E3CD4D23FA207CFCAEAF7A718AFDA1113C7CE`.

## Post-edit live audit

The current Figma MCP scan enumerated all 56 v0.31 and 15 v0.32 editable
frames. Direct-child geometry still has the same eight violations recorded in
the parent audit: four in v0.31 and four in v0.32. None is in P1-01.

The current text scan returned 1,351 v0.31 and 579 v0.32 text nodes. It still
finds exactly 88 unsupported-family nodes: 86 Inter, one Plus Jakarta Sans, and
one mixed-family node. The overall text-node count differs from the prior audit
(`1,930` current versus `1,977` prior), so that denominator drift is explicitly
fail-closed rather than silently normalized. The unsupported count and all eight
geometry blockers are unchanged.

Machine-readable evidence is in
`output-evidence/ui-v031/UI-CC-2026-07-21-G4B/W3/live-audit-2026-07-22/figma-live-audit-summary-p1-01-no-rails.json`.

## W3 status

P1-01 passes the approved no-rails delta. W3 as a whole remains `NOT_PASS`
until the 77-row responsive matrix exists, `77/77` proof frames are present,
unsupported font families and geometry violations are zero, historical
fingerprints match, and the Product Owner approves the complete result.
