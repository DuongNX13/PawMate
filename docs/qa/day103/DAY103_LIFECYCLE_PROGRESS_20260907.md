# Day103 permission lifecycle — IN PROGRESS / ACCEPTANCE BLOCKED

> Cập nhật mới nhất: xem `DAY103_CLOSURE_BLOCKER_REVIEW_20260907.md`. Full838 PASS +1 existing skip, focused28 PASS; GPS deadline mutation red/green; original AVD27/27 unchanged. Emulator/viewer đã dừng, local.properties restored, P alias đã bỏ. Hybrid chưa có thao tác của user và chưa PASS. Các trạng thái process phía dưới là lịch sử.

## Cập nhật 2026-09-07 sau khi được phép sửa môi trường

- Short-path đồng nhất: P: → D:/My Playground; cwd P:/PawMate/mobile, SDK P:/tools/flutter. Native test hook chạy được. Lockfile không đổi. Pub get vẫn exit1 ở bước desktop symlink; không bật Developer Mode.
- Đã có RED tại assertion trong red-shortpath.stdout.log (exit1), sau đó GREEN. Chỉ hai production files service/picker được sửa lifecycle: permission không bị tính vào GPS deadline8s; request context hủy/bỏ kết quả cũ; chống duplicate permission request.
- Rescue suite125 PASS; full suite836 PASS +1 conditional backend/logout skip; analyze0 issues. QA và production debug APK build exit0. Đây không thay thế device acceptance.
- QA APK SHA256: 813E4BB2F2DDC9E9095895A110E1A624547F072E141F21FAE7603B89909DB146.
- Production debug APK SHA256: 89BFEE3CCB40821C380CEA9469D040BA383400FA59D8C917FC3ABB7ADCE330F3.
- Clone API35 cold boot chạy headless/software sau một correction cho Qt/OpenGL crash. Original AVD không được sửa có chủ ý; đối chiếu hash cuối vẫn chưa chạy.
- AER03b: system permission dialog chờ tổng khoảng84 giây; grant một lần → GPS10.7768983,106.7009 trong3984ms acquisition → Confirm trả kết quả. Evidence aer03b-inject và aer03b-confirm. Chưa đóng verdict vì còn diagnostic/provenance review.
- AER04: Deny thật → thông báo permission → hai ô trống → nhập10.7769/106.7009 → Apply/Confirm trả đúng kết quả tại aer04-confirm-visible. Lần đầu harness tap xuyên vùng IME và thêm ký tự69: giữ bằng chứng aer04-apply/aer04-confirm; correction đóng IME và nhập lại đúng. Không coi đây là final clean acceptance run.
- Harness sửa: bounded3 hierarchy reads khi locator chưa xuất hiện; chỉ bấm đúng một control enabled trong đúng package; chặn semantic tap khi mInputShown=true. Guard IME mới cần counterfactual verification trước khi claim hoàn tất harness.
- TalkBack15 real service/touch exploration đã bật; swipe canary không chuyển focus. Tap injection kích hoạt counter nhưng focus vẫn Quay lại: KHÔNG phải proof TalkBack action. Dừng tự động và chuyển hybrid theo phê duyệt. Video canary.mp4 chưa review đầy đủ. Sáu journeys chưa PASS.
- AER01/02/03a/05/06/07/08 cần chạy đủ trên artifact cuối, cộng real TalkBack journeys, crash/PII scan, manifest và cleanup. Day104/105 NOT_STARTED.
- Live tại checkpoint: emulator-5556, owner launcher49004, P: mapping đang dùng; TalkBack OFF. Không kill ADB server hoặc emulator khác. Restore từ initial-settings.json và device-owner-correction.json; restore local.properties trước khi bỏ P:; freeze writers rồi hash. Cleanup chưa hoàn tất.

Evidence root: output-evidence/ui-v033-v034-runtime/day-103/android-emulator/lifecycle-20260907-r1.

## Cập nhật 12:10 — chuẩn bị hybrid

- AER05: hai Deny trong cùng case, system button lần2 là permission_deny_and_dont_ask_again_button; package xác nhận USER_FIXED cho coarse/fine; lần GPS tiếp theo không loop dialog. Manual từ trống → Confirm đúng10.776900/106.700900 (aer05-confirm).
- AER06: location OFF; system GMS warning được capture/đóng riêng; app báo định vị đang tắt; manual từ trống Confirm đúng fixture (aer06-confirm).
- AER07: ON và relaunch không pm clear/reinstall; GPS acquisition3719ms (aer07-gps).
- AER08: connectivity Active default network:none; real-map fallback xuất hiện, offline retry vẫn fallback; manual Confirm đúng fixture. Bật wifi/data lại, mở picker tải được tile thật và marker (aer08-recovery-open/screen.png đã review). Log request-error riêng chưa tìm thấy: cần bổ sung oracle này, không suy từ screenshot thành đầy đủ request tracing.
- AER01 immutable, production-final và QA-final: pull installed-base.apk, SHA256 khớp nguồn; cold-launch/capture. Immutable screenshot đã review onboarding. Production screenshot và final diagnostic classification còn cần review.
- AER03a system grant nhanh, acquisition3847ms rồi Confirm; AER02 granted/cold acquisition3671ms, Hủy không trả Confirm mới.
- Scan sơ bộ92 logcat AER/production: zero matches FATAL EXCEPTION, ANR in, Unhandled Exception, E/flutter, MissingPluginException, PlatformException. Đây chưa phải full time/process-correlated diagnostic validator.
- Protected7 paths zero diff; original gate và lockfile hash khớp baseline tại checkpoint. Original AVD comparison/final cleanup chưa làm.
- IME guard live: imeguard-reject chỉ có dumpsys command, không tap khi bàn phím mở; đóng IME rồi Hủy thành công. Red evidence cũ aer04-apply/confirm giữ nguyên.
- Portable scrcpy4.1 lấy từ https://github.com/Genymobile/scrcpy/releases/tag/v4.1, zip SHA2565b12172b3264b2889f4583ee64752ce832e29bc8b1089dca81093459697165db khớp official release asset digest. Không cài hệ thống, không thay ADB. Thư mục hybrid-tooling trong run root.
- Viewer PID40920, title Day103-TalkBack-Hybrid, texture1080x2400, direct3d11; time-limit600s. Đang canary, counter0, focusQuay lại. TalkBack ON/touch exploration1/font1.0. Chưa ghi lượt hybrid; chờ user xác nhận thấy cửa sổ. Không dùng injected canary cũ làm PASS. Sau canary thật mới sáu journeys font2.0.

Gate vẫn BLOCKED: hybrid, evidence gaps/final diagnostics, regression boundary checks còn thiếu và cleanup/manifest chưa đóng. Day104/105 NOT_STARTED.

## Lịch sử trước correction — giữ để truy vết, không phải trạng thái hiện tại

User approved full closure plan. This attempt prepared a new baseline and added a widget regression that holds a real production-service permission dependency pending for 30 seconds, grants it, and expects one GPS request and successful Confirm.

## Executed, not inferred

- No production code changed. The delayed-permission test is UNPROVEN, not RED: execution never reached its assertion.
- Initial flutter test: exit1, objective_c native hook fails because SDK path contains spaces (`D:\My` not recognized).
- One correction used P:/tools/flutter but command cwd remained D:/My Playground/PawMate/mobile: exit1, hook path still contains spaces and Dart returns reserved64. First failures retained in red.stdout/stderr and red-corrected.stdout/stderr, separate exitcode files.
- Stop after this correction; no repeated model/device calls. No emulator boot, no TalkBack run, no runtime claim.
- Baseline production service/picker, pubspec.lock, local.properties and original gate compared unchanged after attempts. P mapping created by this attempt removed.
- Initial dirty snapshot enumeration entered historical Gradle cache paths; interrupted owned command, narrowed hash inventory to app source/tests/config, Day103 scripts and management/QA docs. Dirty status is pre-test; scoped content hashes include the new test and must not be labeled pre-test. Exact production rollback copies were captured first.
- PowerShell5 Java -version wrapper treated normal stderr as NativeCommandError. This is a collector failure, not missing JDK; version output identifies17.0.19. W0 remains incomplete.

## Remaining correction preflight

Use one consistent short logical workspace: P: maps D:/My Playground, cwd P:/PawMate/mobile, SDK P:/tools/flutter. Inspect/regenerate package configuration in that cwd without changing lockfile, and verify effective hook paths before test invocation. Run native commands through a wrapper that separates stderr from exit status. Do not treat only changing executable path as complete environment correction.

Then rerun the delayed-permission test, require assertion-level RED, implement only approved lifecycle delta, require GREEN and complete W2-W6. Current test fake map is widget-only; no system/GPS/TalkBack coverage claimed.

Day103 addendum stays BLOCKED. Day104/105 NOT_STARTED. No change to historical PASS gate. New evidence root: output-evidence/ui-v033-v034-runtime/day-103/android-emulator/lifecycle-20260907-r1.
