# PawMate Dev Mode v0.27 Native Editable Full Status

Generated: 2026-06-05T11:38:42.024Z

## Verdict

This batch rebuild creates native editable Figma frames for Phase 1, Phase 2, and state coverage screens. The reference PNG remains beside each native frame only for comparison and is not part of the editable UI.

Do not treat visual diff alone as a failure when a screen intentionally diverges from the old PNG due to accepted product edits. Treat `FAIL_STRUCTURE`, `BLOCKED_SOURCE_MISSING`, text overlap, text out-of-frame, or font fallback as priority issues.

## Summary

- Figma section: `PawMate Native Editable Rebuild v0.27 - Full Flow + States - TRUE EDITABLE`
- Section id: `382:87177`
- Screens in scope: 56
- Pass: 2
- Warn: 54
- Fail: 0
- Blocked: 0
- noFullPngTruth pass: 56/56

## Screen QA

| Screen | Group | Status | Diff % | Text | Images | Icon crops | QA issues | Native frame |
|---|---:|---|---:|---:|---:|---:|---:|---|
| P1-01 | Phase 1 | PASS_NATIVE_EDITABLE | 4.0287 | 8 | 1 | 0 | 0 | 382:87181 |
| P1-02 | Phase 1 | WARN_VISUAL_DIFF | 7.0616 | 11 | 1 | 2 | 1 | 382:87198 |
| P1-03 | Phase 1 | WARN_VISUAL_DIFF | 5.6726 | 12 | 1 | 2 | 0 | 382:87222 |
| P1-04 | Phase 1 | WARN_VISUAL_DIFF | 14.0537 | 8 | 1 | 3 | 1 | 382:87248 |
| P1-05 | Phase 1 | WARN_VISUAL_DIFF | 9.2286 | 16 | 8 | 6 | 0 | 382:87277 |
| P1-06 | Phase 1 | WARN_VISUAL_DIFF | 6.4327 | 21 | 0 | 5 | 0 | 382:87326 |
| P1-07 | Phase 1 | WARN_VISUAL_DIFF | 22.5018 | 28 | 11 | 8 | 0 | 382:87373 |
| P1-08 | Phase 1 | WARN_VISUAL_DIFF | 11.6053 | 24 | 12 | 13 | 0 | 382:87450 |
| P1-09 | Phase 1 | WARN_VISUAL_DIFF | 11.608 | 29 | 9 | 7 | 0 | 382:87532 |
| P1-10 | Phase 1 | WARN_VISUAL_DIFF | 7.4611 | 17 | 1 | 9 | 0 | 382:87607 |
| P1-11 | Phase 1 | WARN_VISUAL_DIFF | 5.3412 | 15 | 1 | 8 | 1 | 382:87650 |
| P1-12 | Phase 1 | WARN_VISUAL_DIFF | 8.9318 | 26 | 6 | 11 | 0 | 382:87693 |
| P1-13 | Phase 1 | WARN_VISUAL_DIFF | 11.2283 | 19 | 3 | 10 | 0 | 382:87766 |
| P1-14 | Phase 1 | WARN_VISUAL_DIFF | 9.2824 | 37 | 8 | 12 | 1 | 382:87817 |
| P1-15 | Phase 1 | WARN_VISUAL_DIFF | 10.995 | 21 | 5 | 6 | 0 | 382:87910 |
| P1-16 | Phase 1 | WARN_VISUAL_DIFF | 7.8248 | 19 | 8 | 9 | 0 | 382:87970 |
| P2-01 | Phase 2 | WARN_VISUAL_DIFF | 9.6269 | 21 | 9 | 6 | 0 | 382:88033 |
| P2-02 | Phase 2 | WARN_VISUAL_DIFF | 12.9688 | 14 | 2 | 8 | 0 | 382:88086 |
| P2-03 | Phase 2 | WARN_VISUAL_DIFF | 9.7664 | 15 | 0 | 3 | 3 | 382:88127 |
| P2-04 | Phase 2 | WARN_VISUAL_DIFF | 8.656 | 12 | 1 | 4 | 2 | 382:88162 |
| P2-05 | Phase 2 | WARN_VISUAL_DIFF | 11.1809 | 19 | 2 | 8 | 0 | 382:88194 |
| P2-06 | Phase 2 | WARN_VISUAL_DIFF | 8.8064 | 18 | 1 | 5 | 1 | 382:88254 |
| P2-07 | Phase 2 | WARN_VISUAL_DIFF | 15.1668 | 19 | 2 | 6 | 2 | 382:88298 |
| P2-08 | Phase 2 | WARN_VISUAL_DIFF | 13.539 | 21 | 10 | 10 | 2 | 382:88345 |
| P2-09 | Phase 2 | WARN_VISUAL_DIFF | 20.964 | 15 | 6 | 8 | 2 | 382:88413 |
| P2-10 | Phase 2 | WARN_VISUAL_DIFF | 11.0639 | 13 | 1 | 10 | 1 | 382:88466 |
| P2-11 | Phase 2 | WARN_VISUAL_DIFF | 7.8029 | 16 | 1 | 4 | 1 | 382:88508 |
| P2-12 | Phase 2 | WARN_VISUAL_DIFF | 12.658 | 11 | 1 | 7 | 1 | 382:88546 |
| P2-13 | Phase 2 | WARN_VISUAL_DIFF | 10.5137 | 31 | 6 | 10 | 1 | 382:88586 |
| P2-14 | Phase 2 | WARN_VISUAL_DIFF | 9.2788 | 21 | 0 | 2 | 3 | 382:88664 |
| P2-15 | Phase 2 | WARN_VISUAL_DIFF | 11.2088 | 15 | 0 | 3 | 0 | 382:88705 |
| P2-16 | Phase 2 | WARN_VISUAL_DIFF | 9.3383 | 20 | 6 | 10 | 0 | 382:88745 |
| ST-01 | State Coverage | WARN_VISUAL_DIFF | 16.7484 | 11 | 6 | 4 | 0 | 382:88811 |
| ST-02 | State Coverage | WARN_VISUAL_DIFF | 15.6495 | 11 | 7 | 4 | 3 | 382:88842 |
| ST-03 | State Coverage | WARN_VISUAL_DIFF | 8.447 | 6 | 5 | 3 | 0 | 382:88894 |
| ST-04 | State Coverage | WARN_VISUAL_DIFF | 5.8464 | 10 | 6 | 5 | 1 | 382:88945 |
| ST-05 | State Coverage | WARN_VISUAL_DIFF | 11.9188 | 13 | 7 | 4 | 2 | 382:88980 |
| ST-06 | State Coverage | WARN_VISUAL_DIFF | 14.1922 | 14 | 6 | 6 | 1 | 382:89026 |
| ST-07 | State Coverage | WARN_VISUAL_DIFF | 5.0194 | 2 | 1 | 0 | 1 | 383:89071 |
| ST-08 | State Coverage | PASS_NATIVE_EDITABLE | 4.3234 | 9 | 1 | 4 | 0 | 383:89081 |
| ST-09 | State Coverage | WARN_VISUAL_DIFF | 11.1213 | 5 | 1 | 5 | 0 | 383:89107 |
| ST-10 | State Coverage | WARN_VISUAL_DIFF | 6.1742 | 11 | 1 | 5 | 0 | 383:89125 |
| ST-11 | State Coverage | WARN_VISUAL_DIFF | 8.5761 | 15 | 6 | 8 | 1 | 383:89158 |
| ST-12 | State Coverage | WARN_VISUAL_DIFF | 13.5168 | 15 | 6 | 5 | 0 | 383:89204 |
| ST-13 | State Coverage | WARN_VISUAL_DIFF | 14.9976 | 14 | 2 | 5 | 0 | 383:89243 |
| ST-14 | State Coverage | WARN_VISUAL_DIFF | 7.0656 | 9 | 2 | 3 | 1 | 383:89281 |
| ST-15 | State Coverage | WARN_VISUAL_DIFF | 40.8142 | 11 | 6 | 5 | 0 | 383:89306 |
| ST-16 | State Coverage | WARN_VISUAL_DIFF | 11.2076 | 13 | 1 | 11 | 1 | 383:89339 |
| ST-17 | State Coverage | WARN_VISUAL_DIFF | 6.3911 | 12 | 1 | 2 | 1 | 383:89383 |
| ST-18 | State Coverage | WARN_VISUAL_DIFF | 8.1325 | 15 | 8 | 5 | 3 | 383:89412 |
| ST-19 | State Coverage | WARN_VISUAL_DIFF | 8.6633 | 12 | 2 | 7 | 1 | 383:89458 |
| ST-20 | State Coverage | WARN_VISUAL_DIFF | 15.6064 | 10 | 6 | 1 | 0 | 383:89491 |
| ST-21 | State Coverage | WARN_VISUAL_DIFF | 7.894 | 7 | 2 | 2 | 2 | 383:89523 |
| ST-22 | State Coverage | WARN_VISUAL_DIFF | 16.1563 | 13 | 7 | 3 | 0 | 383:89545 |
| ST-23 | State Coverage | WARN_VISUAL_DIFF | 11.4987 | 25 | 9 | 9 | 0 | 383:89582 |
| ST-24 | State Coverage | WARN_VISUAL_DIFF | 12.6401 | 11 | 6 | 2 | 1 | 383:89645 |

## Guardrails

- Bottom nav must remain Home / Vet / Health / Rescue / Profile.
- No visible full-screen PNG is allowed inside `NativeEditable/*` frames.
- Text must be editable Figma TEXT nodes with real font size, weight, color, and bounds.
- Screens with `WARN_VISUAL_DIFF` need human UI review before coding handoff, but are structurally editable unless another QA issue is listed.
