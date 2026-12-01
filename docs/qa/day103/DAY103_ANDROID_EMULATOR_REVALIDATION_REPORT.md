# Day 103 Android Emulator Revalidation — PASS

Ngày đóng: 17/09/2026. Run nghiệm thu: `closure-20260917-0927-r4`.

## Kết luận

Day 103 Android addendum đã **PASS**. Cả 15 case/subcase đều PASS trên cùng
fingerprint source/APK cuối; acceptance validator và cleanup/provenance
validator đều PASS. Day 104 chuyển sang `READY_NOT_STARTED` nhưng chưa được tính
là đã triển khai trong báo cáo này.

Gate gốc `D103-EXIT-20260904.json` không bị sửa; SHA-256 sau closure là
`90E2CFECDB393BACD4B4DBC88DD36B8206500A0F3A32359699DD42C8C8EC4ED0`.
Production Flutter, backend, router, feature flags và lockfile không bị thay đổi
trong lượt nghiệm thu cuối.

## Môi trường và artifact

- Thiết bị: disposable clone Android API 36, serial `emulator-5556`, software
  renderer, headless host UI. Deviation khỏi API 35 đã được khóa trước khi chạy
  do API 35 controller nhận fixture nhưng LocationManager không tiêu thụ.
- QA APK SHA-256:
  `37914FEACD0A5EDF7B705A04D2656849D65BD056A2F228E7A2FC73C3C72D2AB7`.
- Production debug APK SHA-256:
  `2A70A6E88CEBDB96EB6B618D086BD568D0C294E869D5E8F4CA1837165D6EE19F`.
- Day 103 immutable APK SHA-256:
  `E69C72EB2AAA7C36C5D32740D32AB041D1FAB40C38E2F0B0C6EA83AA1063C3AD`.
- Source fingerprint:
  `95FA6E55A6A2D8582BEB0558A40CE296B6433BA65A0AF8740804B666423A7B9A`.
- Production smoke trên APK cuối PASS; installed hash khớp source APK và
  production defaults vẫn `rescueBrowse=false`, `rescueCreate=false`.

## Matrix nghiệm thu

| ID | Verdict | Bằng chứng hành vi chính |
| --- | --- | --- |
| AER-01 | PASS | Immutable APK đúng hash, cold-launch ổn định, không fatal/ANR. |
| AER-02 | PASS | GPS trả `10.7768983,106.7009` trong 4327 ms; chưa commit trước Confirm. |
| AER-03a | PASS | Permission Controller thật; grant nhanh rồi GPS/Confirm, không retry GPS. |
| AER-03b | PASS | Giữ system dialog 30 giây; sau grant GPS/Confirm vẫn hoàn tất, không retry. |
| AER-04 | PASS | Deny thật; error/live-region và manual fallback từ hai ô trống hoạt động. |
| AER-05 | PASS | Hai lần deny tạo `USER_FIXED`; không dialog loop; manual fallback hoàn tất. |
| AER-06 | PASS | Location OFF báo đúng lỗi, không treo; manual fallback hoàn tất. |
| AER-07 | PASS | Location ON lại, không clear/reinstall; GPS phục hồi. |
| AER-08 | PASS | Mất mạng thật tạo production map fallback; manual/retry và tile recovery PASS. |
| AER-TB-01 | PASS | Font scale 2.0, layout không vỡ; two-finger scroll tới manual latitude. |
| AER-TB-02 | PASS | 18 native gesture actions đi qua đủ semantic stops theo đúng thứ tự. |
| AER-TB-03 | PASS | Confirm disabled được thể hiện trong tree; không có actionable control thiếu tên. |
| AER-TB-04 | PASS | Permission error/live-region được quan sát; manual fallback reachable. |
| AER-TB-05 | PASS | 35 native gesture actions nhập hai tọa độ qua Gboard, Apply/Confirm bằng TalkBack và trả đúng fixture. |
| AER-TB-06 | PASS | Hủy giữ `RESULT: NONE`; focus quay về `Mở bộ chọn vị trí`. |

Không claim chất lượng phát âm tiếng Việt vì lane không thu/review audio.

## Regression, diagnostics và privacy

- Harness Node: 37/37 PASS. Scroll acceptance có positive fixture và
  counterfactual identical-tree rejection.
- Lifecycle regression: controlled mutation 9 giây RED exit `1`; restored
  deadline 8 giây GREEN exit `0`.
- Focused Day 103: 28 PASS, exit `0`.
- Full cached regression trên source khóa: 838 PASS + 1 skip có sẵn, exit `0`;
  full final 10/09: 872 PASS + 1 skip có sẵn, exit `0`. Skip không được tính
  thành PASS.
- Analyze final và hai APK build final đều exit `0`.
- Crash scan trên final device log, production smoke và logcat của các Android
  case: 0 match cho `FATAL EXCEPTION`, app ANR, Flutter fatal,
  `MissingPluginException` hoặc `PlatformException`.
- Secret scan 117 text artifacts: 0 bearer/JWT/private-key/API-key finding.
  Tọa độ `10.7769,106.7009` là fixture công khai; raw system logs vẫn giữ local.

## Cleanup và provenance

- Settings đã restore: location ON, accessibility/TalkBack OFF, touch
  exploration OFF, font scale 1.0; network và permission state được đọc lại.
- Collector đã xóa; serial `emulator-5556`, owner PID `14664` và ổ `P:` đều
  vắng sau cleanup; không còn writer Day 103.
- Original AVD và 11 protected paths không đổi. Clone disposable thuộc run đã
  được dừng; không dừng ADB server hay emulator khác.
- Acceptance validation: PASS, errors `[]`.
- Cleanup/provenance validation: PASS, errors `[]`.
- Closure evidence: PASS, 15 unique case IDs, errors `[]`.

## Giới hạn còn lại

Emulator proof không thay thế GPS phần cứng trên thiết bị thật, iOS hoặc
VoiceOver. Đây không phải blocker của Android addendum đã duyệt và không được
diễn giải thành bằng chứng cross-platform.

## Evidence chính

- `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260917-0927-r4/acceptance-manifest.json`
- `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260917-0927-r4/final-validation.json`
- `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260917-0927-r4/closure-evidence.json`
- `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260917-0927-r4/crash-scan.json`
- `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260917-0927-r4/privacy-scan.json`
- `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260917-0927-r4/closure-integrity-manifest.json`
- `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260917-0927-r4/closure-integrity-validation.json`
