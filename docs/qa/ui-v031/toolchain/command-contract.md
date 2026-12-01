# PawMate v0.31 — Toolchain and command contract

Baseline: `ui-v031-20260721-4910aa0e`  
Scope owner: UI v0.31 change control  
Default repository root: `D:\My Playground\PawMate`

## 1. Rules shared by every command

1. Commands run from the working directory stated in this document. Do not
   infer another repository from IDE tabs.
2. Local Flutter commands use only `D:\flutter\bin\flutter.bat`, through
   `scripts\dev\pawmate-flutter.ps1`. The alternate Flutter checkout under
   `D:\My Playground\tools` is not an approved W0 launcher even though it has
   the same revision today.
3. Run the W0 preflight before any Flutter command. Exit code `2` is a hard
   toolchain drift and blocks the wave.
4. After dependency restore, verification commands use `--no-pub`. A command
   must not silently update `pubspec.lock`.
5. Save the first failure. Retry behavior is defined by
   [retry-policy.md](retry-policy.md).
6. Do not put tokens, passwords, cookies, real email addresses, exact Rescue
   locations, or full environment values in command lines or artifacts.
7. `--update-goldens` is never part of a normal verification command. It is a
   separately approved baseline-change command.
8. `PASS` means exit code `0`, all command-specific assertions passed, and the
   evidence manifest validates. A readable log alone is not proof of PASS.

## 2. W0 commands

| Gate | Working directory | Exact command | PASS | Artifact |
|---|---|---|---|---|
| Toolchain preflight | repository root | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ci\ui-v031\toolchain\verify-toolchain-preflight.ps1` | Exit `0`; result `PASS` or `PASS_WITH_KNOWN_GAPS`; required failure count `0` | `output-evidence/ui-v031/<baseline>/W0/toolchain/preflight-result.json` |
| Lock JSON syntax | repository root | `Get-Content docs\qa\ui-v031\toolchain\TOOLCHAIN_LOCK.json -Encoding utf8 \| ConvertFrom-Json \| Out-Null` | Exit `0` | W0 verification log |
| Evidence schema syntax | repository root | `Get-Content docs\qa\ui-v031\toolchain\evidence-manifest.schema.json -Encoding utf8 \| ConvertFrom-Json \| Out-Null` | Exit `0` | W0 verification log |
| Protected-source diff | repository root | Re-run the toolchain preflight after all W0 files are created | All nine protected source hashes match | Same preflight result |

The preflight script is read-only against the repository. Redirecting its JSON
output to the allowed evidence folder is an operation performed by the caller,
not by the script.

## 3. Mobile commands for later waves

All rows below use working directory `D:\My Playground\PawMate\mobile`.
They are defined here but are not executed by bounded W0.

`$flutter` below means:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ..\scripts\dev\pawmate-flutter.ps1
```

| Gate | Exact arguments after `$flutter` | Exit-code PASS | Primary artifact |
|---|---|---:|---|
| Dependency restore | `pub get` | 0 and `pubspec.lock` SHA-256 remains the W0 lock | `mobile/pub-get.log` plus before/after hash |
| Analyze | `analyze --no-pub` | 0 and `No issues found` | `mobile/analyze.log` |
| Focused wave tests | `test --no-pub <paths from the wave traceability manifest>` | 0; no unexpected skip | `mobile/focused-test.log` |
| Visual compare | `test --no-pub test/visual` | 0; unexpected diff count 0 | log, failure images, golden hash manifest |
| Full test and coverage | `test --no-pub --coverage` | 0; only the allowlisted intentional skip | log and `mobile/coverage/lcov.info` |
| Android debug build | `build apk --debug --no-pub` | 0 | `mobile/build/app/outputs/flutter-apk/app-debug.apk` plus SHA-256 |
| Android device journey | `test --no-pub -d emulator-5554 integration_test/<journey>_test.dart` | 0; expected device/API recorded | log, screenshot/video, logcat filter |

Golden baseline change, only after design approval:

```powershell
$flutter test --no-pub --update-goldens test/visual
```

Before this command, archive the current masters and failure directory, record
the approver, and attach the reviewed before/after contact sheet. A green run
after an unapproved update does not count as a valid visual PASS.

### Coverage contract

- Mobile coverage is **line coverage only**. Current `lcov.info` has no branch
  records (`BRF=0`, `BRH=0`), so the plan must not claim mobile branch coverage.
- Global line gate: at least 80%.
- Changed-scope line gate: at least 90%, measured from an explicit per-wave
  source allowlist rather than the dirty Git diff.
- The scoped coverage verifier does not exist yet. Until it is added and
  machine-verified, `changed scope >=90%` remains `NOT_MEASURABLE`, not PASS.
- Generated Dart may be excluded only when listed in the wave manifest with an
  auditable reason. UI, router, permission, and state code cannot be excluded
  merely because it is difficult to test.

## 4. Backend cross-impact commands

Working directory: `D:\My Playground\PawMate\backend`.

| Gate | Command | PASS | Artifact |
|---|---|---|---|
| Install | `npm ci` | exit 0 and lockfile unchanged | install log |
| Lint | `npm run lint` | exit 0 | lint log |
| Test | `npm test` | exit 0; skip inventory equals approved baseline | test log |
| Build | `npm run build` | exit 0 | build log |
| Coverage | `npm run test:coverage` | exit 0; record lines/statements/functions/branches separately | coverage summary |
| Prisma schema | `npm run prisma:validate` | exit 0 | validation log |
| Production audit | `npm audit --omit=dev` | exit 0 and zero production vulnerabilities | JSON/log |

These commands are cross-impact checks only for the UI lane. They do not
authorize edits under `backend/` or changes to Day 37/38 status.

## 5. Cloud iOS commands

Codemagic app: `69fb006fcb6fc5b8a49301e3`.

| Gate | Workflow | Build command already declared in repo | Artifact |
|---|---|---|---|
| Simulator baseline | `ios-appetize-simulator-smoke` | `flutter build ios --simulator --debug` with declared dart-defines | `PawMate-appetize-simulator.zip` and complete build log |
| Signed device path | `ios-real-device-smoke` | `flutter build ipa --release` | IPA/XCArchive and complete build log |

Before the next native iOS wave, the simulator workflow must capture:

```bash
flutter --version
dart --version
xcodebuild -version
sw_vers
pod --version
xcrun simctl list runtimes
```

The current selectors `flutter: stable`, `xcode: latest`, and
`cocoapods: default` are moving aliases. The current code also has no Podfile or
Podfile.lock while Swift Package Manager is disabled. Therefore old successful
build IDs do not satisfy the new baseline. Exact cloud versions may be pinned
only after a current-code build records values supported by Codemagic.

## 6. Artifact contract

Small, reviewable evidence uses:

```text
output-evidence/ui-v031/<baseline-id>/<wave>/<platform>/<artifact>
```

Large logs, videos, APK/IPA/ZIP outputs should be uploaded as CI artifacts and
referenced by immutable build/run ID. Until CI upload and retention are added,
that durability lane is a known gap and G4B cannot claim durable cloud evidence.

Every artifact entry must conform to
[evidence-manifest.schema.json](evidence-manifest.schema.json), include SHA-256,
and pass redaction review before upload.

`dirty_snapshot_sha256` is the SHA-256 of UTF-8 text produced by
`git status --porcelain=v1`, preserving Git order, joining records with LF, and
adding one final LF. It identifies the worktree status snapshot; protected file
content is proven separately by the source hashes in `TOOLCHAIN_LOCK.json`.
