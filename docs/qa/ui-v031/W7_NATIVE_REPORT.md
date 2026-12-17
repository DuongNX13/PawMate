# W7 Native Branding and Platform Report

Baseline: `UI-CC-2026-07-21-G4B`  
Execution date: `2026-07-21`  
Verdict: `IMPLEMENTATION_PASS / POST_CHANGE_IOS_CI_PENDING`

## Outcome

The Android and iOS native configuration now matches the PawMate v0.31 design
contract: PawMate display name, portrait-only phone layout, Chocomint launch
surface, generated launcher icons, and a PawMate splash mark. The native
validator reports no failure, and the final Android debug APK builds and runs on
API 34, 35, and 36.

W7 is not an unconditional formal PASS. The only successful iOS simulator build
currently recorded is the pre-rework Codemagic baseline
`6a5f426f3432213ac398e71a`. A post-change iOS compile/render run requires the
dirty local tree to be made available to Codemagic through a commit/push, or an
equivalent macOS runner. Neither action was authorized in this worktree.

The Product Owner's `2026-07-22` P1-01 no-rails delta is also newer than every
available iOS simulator artifact. Existing iOS evidence must not be presented as
proof of that visual change.

## Native contract

| Surface | Result | Evidence |
|---|---|---|
| Android display name and portrait policy | PASS | `W8/native/codex-rtk-safe-20260721-202608-b8e84e52.raw.txt` |
| Android launcher/adaptive icons and splash resources | PASS | Same native validator; all expected dimensions present |
| iOS display/bundle name, iPhone-only and portrait policy | PASS by static contract | Same native validator |
| iOS app icons | PASS by static contract | Same validator; 1024 icon is RGB with no alpha |
| iOS launch storyboard/assets | PASS by static contract | Same validator |
| Android debug build | PASS | `W8/native/codex-rtk-safe-20260721-203903-31749995.raw.txt` |
| Android device render | PASS | `W8_DEVICE_MATRIX.csv` |
| Post-change iOS simulator compile/render | NOT RUN | Requires a CI-visible source revision or macOS runner |

## Toolchain pins

- Flutter `3.44.7` in Codemagic.
- Xcode `26.4`.
- CocoaPods `1.16.2`.
- Java `17`.
- The pins are based on the live successful pre-rework simulator build and are
  encoded in `codemagic.yaml`; they do not substitute for a post-change run.

## Exit recommendation

Accept W7 implementation and Android/native static verification. Keep G4B
closed until a post-change iOS simulator compile/render succeeds. A CI outage or
missing source revision is not a product regression, but it still prevents the
W7 formal exit required by W8.

## Post-W3/W8 revalidation addendum — 2026-07-22 17:24 ICT

The W3 upstream contract is now `PASS` and the deterministic native checks were
rerun. Native branding validation is `PASS` (33/33 checks), Android golden/build
and API 34/35/36 device evidence remain `PASS`, and the static iOS contract is
`PASS`. `xcodebuild` and a Codemagic CLI are not installed on this Windows
runner, and no CI-visible source revision was authorized, so the required
post-change iOS simulator compile/render is still `NOT_RUN`.

Formal W7 status remains `IMPLEMENTATION_PASS / POST_CHANGE_IOS_CI_PENDING`.
This is the only W7 blocker; it is not evidence of an iOS product regression.

## Successor current-state overlay — 2026-07-22 18:28 ICT

The current native-branding validator supersedes the historical `33/33`
summary above. Its present result is `PASS`: `50` checks, `0` failures. The
count comprises `46` unique check IDs plus `4` repeated asset checks; repeated
asset checks are reported transparently and are not counted as additional
unique contracts.

This stronger deterministic result does not supply the missing post-change iOS
compile/render proof. W7 therefore remains
`PARTIAL_PASS / POST_CHANGE_IOS_CI_PENDING`, and G4B remains fail-closed.
VoiceOver is tracked in G4C and is not part of the G4B denominator.
