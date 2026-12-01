# Day 54 — Dependency, license, security and toolchain audit

## Verdict

`DEPENDENCY_COMPATIBILITY_ACCEPTED_FOR_DAY54_EXIT_PREPARATION`

`share_plus 11.1.0` and its resolved local dependency closure are reproducible from `mobile/pubspec.lock`. The exact version is pinned rather than left on a caret range. Its cached requirements are compatible with the PawMate toolchain: AGP `8.11.1 >= 8.3.0` and Gradle `9.1.0 >= 8.4`. The license set introduced by the solver is permissive. The path-safe Flutter launcher is proven to be the same SDK, not a second toolchain. This closes the earlier `share_plus 13.3.0` AGP compatibility mismatch, but this audit still does not mark Day 54 PASS.

## Exact source and toolchain identity

| Item                                             | Observed value                                                       | Result                                              |
| ------------------------------------------------ | -------------------------------------------------------------------- | --------------------------------------------------- |
| Working `mobile/pubspec.lock` SHA-256            | `ceb8e616e4a24b3e306be74221ebbfb9970905797676f4c757a9820511a43348`   | pinned                                              |
| HEAD `mobile/pubspec.lock` SHA-256 before Day 54 | `53de28c6d34c1cfc381411a9890251ff7f4b9cd9e04e1a3e7132c1360849430b`   | baseline                                            |
| `mobile/pubspec.yaml` SHA-256                    | `620c228bd1f7d7acec7b7721f75fe3be5a214d2bcaff23a4d5dd51074ce48919`   | pinned at audit time                                |
| Flutter                                          | `3.41.6` stable, revision `db50e20168db8fee486b9abf32fc912de3bc5b6a` | meets `>=3.22.0`                                    |
| Dart                                             | `3.11.4`                                                             | meets `>=3.4.0 <4.0.0`                              |
| Java                                             | Temurin `17.0.19`                                                    | meets Java 17                                       |
| Kotlin plugin                                    | `2.2.20`                                                             | no stricter `share_plus 11.1.0` requirement         |
| Gradle wrapper                                   | `9.1.0`                                                              | meets `>=8.4`                                       |
| AGP                                              | `8.11.1`                                                             | meets `>=8.3.0`                                     |
| Android compile/min/target                       | Flutter SDK defaults `36 / 24 / 36`                                  | meets compile SDK `34`; plugin min SDK `19` covered |
| iOS deployment target                            | `13.0`                                                               | meets cached README `>=12.0`                        |
| macOS deployment target                          | `10.15`                                                              | meets cached README `>=10.14`                       |

The cached `share_plus 11.1.0` README and native metadata agree on iOS `12.0`, macOS `10.14`, Android compile SDK `34` and Android min SDK `19`. PawMate's platform targets meet or exceed all four.

## Windows path-safe launcher

`D:\Flutter` is a Windows junction whose target is exactly `D:\My Playground\tools\flutter`. Running `D:\Flutter\bin\flutter.bat --version --machine` reports the same Flutter revision, engine and Dart version. Therefore:

- use `D:\Flutter\bin\flutter.bat` and `D:\Flutter\bin\dart.bat` for Day 54 commands;
- treat this only as the no-space path workaround for the known Windows native-assets quoting defect;
- do not describe it as a toolchain upgrade or alternate SDK.

This is consistent with the earlier reproducible failure where the `objective_c` native-assets hook invoked the SDK path containing `My Playground` without correct quoting.

## Solver delta

The exact lockfile delta contains two packages:

| Package                         | Before |    After | Relationship                          | License from local `LICENSE` |
| ------------------------------- | -----: | -------: | ------------------------------------- | ---------------------------- |
| `share_plus`                    | absent | `11.1.0` | new direct, exact-pinned dependency   | BSD-3-Clause                 |
| `share_plus_platform_interface` | absent |  `6.1.0` | new direct transitive of `share_plus` | BSD-3-Clause                 |

The full `share_plus` closure was enumerated with `dart pub deps --json`; the two rows above are the only additions/upgrades versus HEAD and therefore the review boundary. In particular, `win32 5.15.0`, `package_info_plus 9.0.1`, `package_info_plus_platform_interface 3.2.1`, `flutter_secure_storage_windows 4.1.0` and `geolocator_linux 0.2.4` stay unchanged.

Local license hashes:

| Package                               | Local `LICENSE` SHA-256                                            |
| ------------------------------------- | ------------------------------------------------------------------ |
| `share_plus-11.1.0`                   | `eb9741a672906ebd01fd9b3bef38f6c82eff250e91149cf404539ee7981079fd` |
| `share_plus_platform_interface-6.1.0` | `3b38d48befd0af70b892e13d10c9e34679416c24a9277f962629951c64d71f4c` |

Hosted-package checksums pinned by `pubspec.lock`:

| Package                               | pub.dev SHA-256                                                    |
| ------------------------------------- | ------------------------------------------------------------------ |
| `share_plus 11.1.0`                   | `d7dc0630a923883c6328ca31b89aa682bacbf2f8304162d29f7c6aaff03a27a1` |
| `share_plus_platform_interface 6.1.0` | `88023e53a13429bd65d8e85e11a9b484f49d4c190abbd96c7932b74d6927cc9a` |

## Security review boundary

The cached source trees for both changed packages were scanned case-insensitively for `CVE-`, `GHSA-` and `security vulnerability`; zero matches were found. The lockfile contains pub.dev SHA-256 checksums for both hosted packages, and the Day 54 consumer uses the native share sheet without adding a PawMate backend secret or new API endpoint.

This is a local-source and integrity review, not a claim that no future registry advisory exists. A release gate must still preserve the resolved lockfile, run the repository's available dependency advisory check, and fail closed if the resolved versions or checksums change.

## Compatibility disposition

| Check                        | Disposition                       |
| ---------------------------- | --------------------------------- |
| Flutter/Dart/Java/Gradle     | PASS                              |
| AGP documented minimum       | PASS — `8.11.1 >= 8.3.0`          |
| Android compile/min SDK      | PASS                              |
| iOS/macOS deployment targets | PASS                              |
| Licenses                     | PASS — BSD-3-Clause only in delta |
| Local advisory-token scan    | PASS_WITH_LIMITATION              |

The prior AGP mismatch is resolved by the exact `share_plus 11.1.0` pin. No AGP upgrade or owner waiver is needed for this dependency.

## Resolver/tooling observation

The `flutter pub get` run resolved and wrote the exact lockfile, then returned exit `1` while Windows attempted to create plugin symlinks with Developer Mode disabled. This is not recorded as a successful end-to-end `flutter pub get`. Resolution is independently readable through `D:\Flutter\bin\dart.bat pub deps --json`, which reports `share_plus 11.1.0` and `share_plus_platform_interface 6.1.0`.

## Final platform proof

- `flutter build apk --debug --no-pub`: exit `0`.
- Preserved APK:
  `output-evidence/day54/android/pawmate-day54-debug.apk`.
- Bytes: `167639470`.
- SHA-256:
  `8A33C18F632B9DB65DCEC1E1FCE429FD8D9D94E693980CE55E5A91A91E6F4083`.
- Share UI truyền `sharePositionOrigin` khác zero, khóa lần gọi thứ hai khi
  native sheet đang mở và chỉ chia sẻ nội dung/mã hồ sơ; không tạo deep link
  `pawmate://` chưa có platform registration.
- `pubspec.yaml` và `pubspec.lock` vẫn đúng hai hash đã pin ở bảng trên sau full
  regression và build.

## Reproduction commands

Run from `D:\My Playground\PawMate`:

```powershell
D:\Flutter\bin\flutter.bat --version --machine
Set-Location mobile
D:\Flutter\bin\dart.bat pub deps --json
Set-Location ..
git diff -- mobile/pubspec.yaml mobile/pubspec.lock
rg -n "com.android.application|org.jetbrains.kotlin.android|distributionUrl|minSdk|IPHONEOS_DEPLOYMENT_TARGET|MACOSX_DEPLOYMENT_TARGET" mobile/android mobile/ios mobile/macos
node --check scripts/ci/adoption-ui/day54-generate-owner-delta.mjs
node scripts/ci/adoption-ui/day54-generate-owner-delta.mjs --mode=audit
```

The last command is read-only preflight. `--mode=generate` chỉ chạy sau khi Day
54 implementation, tests, goldens, status document và exit gate đã ổn định.
