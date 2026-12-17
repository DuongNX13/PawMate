# PawMate Day 12 - Foundation Fix, Verify và Integration

Ngày thực hiện: `14-07-2026`

## Kết luận

**PASS - `D11-FND-001` đã được sửa, Android APK đã build/cài/chạy thành công và Gate
G2 đủ bằng chứng để ký PASS.**

Blocker Windows immutable-workspace của Gradle 8.x đã được xử lý bằng Gradle 9.1.0,
là nhánh chứa bản sửa locking upstream. Day 13 có thể bắt đầu sau khi ledger được ký.

## Thay đổi đã thực hiện

### D11-FND-001 - Fixed CTA bị bàn phím che

- Bỏ `skip` ở regression test có mã `[D11-FND-001]`.
- Sửa `PawMateFixedCtaBar` tại
  `mobile/lib/core/widgets/pawmate_fixed_cta_bar.dart:51-100`.
- Tính `safeBottom`, `imeBottom` và chỉ dành phần chênh lệch IME ở dưới hàng
  action; hàng button giữ chiều cao cố định.
- Không đổi route, CTA copy, navigation hoặc business logic.

### Android build toolchain

- Đổi wrapper từ Gradle `8.14` sang `9.1.0` tại
  `mobile/android/gradle/wrapper/gradle-wrapper.properties`.
- Giữ nguyên AGP `8.11.1`, Kotlin `2.2.20` và JDK `17.0.19`.
- Không sửa Android source, plugin set hoặc business code để né lỗi.

## Evidence gates

| Gate | Kết quả | Evidence |
|---|---:|---|
| Regression CTA `360x844`, IME `300px` | `1/1 PASS` | `temp/proof/day11_20260714/day12_post_fix_cta_v2.log` |
| Pilot foundation + Phase 1 integration | `108/108 PASS` | `temp/proof/day11_20260714/day12_pilot_integration_corrected.log` |
| Full mobile suite sau đổi wrapper | `123/123 PASS` | `temp/proof/day12_20260714/day12_full_mobile_after_gradle910.log` |
| Foundation golden | `13/13 PASS` | `temp/proof/day11_20260714/day12_golden_after_restore.log` |
| Static foundation validator | `16/16 PASS` | `temp/proof/day11_20260714/day12_foundation_validator_after_restore.log` |
| Flutter analyzer sau đổi wrapper | `0 issues` | `temp/proof/day12_20260714/day12_analyze_after_gradle910.log` |
| Flutter dependency resolution | `PASS` | `temp/proof/day12_20260714/day12_flutter_pub_get_final.log` |
| Gradle wrapper | `9.1.0 PASS` | `mobile/android/gradle/wrapper/gradle-wrapper.properties` |
| Debug APK qua `flutter build apk` | `PASS`, `164,073,638` bytes | `temp/proof/day12_20260714/day12_flutter_wrapper_9_1_0_20260714_141225.log` |
| Pixel 7 API 34 install/launch smoke | `PASS`, `0` fatal | `temp/proof/day12_20260714/day12_android_smoke.json` |
| Android runtime screenshot | `PASS` | `temp/proof/day12_20260714/day12_android_smoke_pixel7.png` |
| Backend tests | `16 suites / 79 tests PASS` | `temp/proof/day11_20260714/day12_backend_test.log` |
| Backend build | `PASS` | `temp/proof/day11_20260714/day12_backend_build.log` |
| Backend lint | `PASS` | `temp/proof/day11_20260714/day12_backend_lint.log` |

Golden coverage vẫn gồm `appShell`, `form`, `state` tại `360/390/412/430`; test
intentional-drift cũng pass.

## Blocker đã đóng: Android APK build

### Hiện tượng đã tái hiện

Sau khi dọn generated artifacts, Gradle dừng tại plugin loader trong
`mobile/android/settings.gradle.kts` với:

```text
Could not move temporary workspace .../caches/<gradle>/transforms/<hash>-<uuid>
to immutable location .../caches/<gradle>/transforms/<hash>
java.nio.file.AccessDeniedException
```

Các biến thể sau đều tái hiện lỗi:

1. Wrapper Gradle `8.14` và distribution `8.14.3`.
2. Gradle home mới trong workspace, ở root `D:\`, và qua junction `D:\mp` không có
   khoảng trắng.
3. `--no-daemon`, `--max-workers=1`, `ActiveProcessorCount=1`.
4. Tắt instrumentation agent bằng property chính thức
   `org.gradle.internal.instrumentation.agent=false`.

### Root cause và cách xử lý

- Class: `TOOLCHAIN / GRADLE_WINDOWS_IMMUTABLE_WORKSPACE_LOCKING`.
- Cache Gradle 8.13 có `28` workspace tạm, trong đó `13` hash bị tạo lặp; Gradle
  không move được workspace sang immutable location dù cache nằm ở ổ/path mới.
- Windows Defender real-time monitoring và Controlled Folder Access đều không hoạt
  động tại thời điểm probe; Java NIO move thủ công vẫn pass sau khi Gradle dừng.
- Gradle issue `#31438` mô tả cùng lỗi Windows; PR `#34369` chuyển lại locking
  strategy và được đưa vào milestone Gradle `9.1.0 RC1`.
- Gradle `8.13` vẫn fail trong cache sạch. Gradle `9.1.0` direct build pass, sau đó
  wrapper `9.1.0` qua đúng lệnh Flutter cũng pass và tạo APK.

Evidence chính:

- `temp/proof/day11_20260714/day12_gradle_8_14_3.log`
- `temp/proof/day11_20260714/day12_gradle_root_cache.log`
- `temp/proof/day11_20260714/day12_gradle_nospaces.log`
- `temp/proof/day12_20260714/day12_gradle_8_13_20260714_135320.log`
- `temp/proof/day12_20260714/day12_gradle_9_1_0_retry_20260714_140420.log`
- `temp/proof/day12_20260714/day12_flutter_wrapper_9_1_0_20260714_141225.log`

Upstream reference:

- `https://github.com/gradle/gradle/issues/31438`
- `https://github.com/gradle/gradle/pull/34369`

## Symlink/toolchain note

`flutter pub get` ban đầu từng gặp Windows error `1314`. Sau khi generated plugin
links hợp lệ và Flutter feature config được trả về `(Not set)`, lệnh cuối đã chạy
thành công mà không cần thay đổi global feature flag. Evidence:
`temp/proof/day12_20260714/day12_flutter_pub_get_final.log`.

## Sign-off

- APK SHA-256:
  `09A7C8C25C1A6055FB000037AE97C511CC71640947839FD644E5C91FE1774F7D`.
- Package `com.pawmate.pawmate_mobile`, version `1.0.0`, chạy foreground trên
  `Pixel_7_API_34`; app PID tồn tại và logcat không có `FATAL EXCEPTION`.
- Emulator headless dùng cho proof đã được tắt; không còn process Gradle probe chạy
  nền.
- Gate `G2 = PASS`; Day 13 là next scope hợp lệ.

Rủi ro còn lại không block: build có deprecation warning liên quan Kotlin DSL/Gradle
và cần được xử lý trước khi nâng lên Gradle 10.

## Process gap

Ba checklist được AGENTS.md yêu cầu trong Knowledge Vault chưa tồn tại trên disk:

- `D:\My Playground\Vault Obsidian\Knowledge Vault\QUICK-REFERENCE.md`
- `D:\My Playground\Vault Obsidian\Knowledge Vault\Code-Review-Checklist.md`
- `D:\My Playground\Vault Obsidian\Knowledge Vault\Quality-Gates.md`

Đã thay thế bằng static validator, focused/full regression, golden, analyzer, backend
test/build/lint và self-review; đây là gap quy trình, không xoá khỏi báo cáo.
