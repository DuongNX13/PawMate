# Day 91 — Pet, Home, Profile, Pet Detail/Edit

## Kết luận

`D91-EXIT-20260828`: **PASS**.

P1-05/P1-07/P1-16 được giữ verify-only theo A0. P1-06, DT-01 và DT-02 đã
được hoàn thiện trong đúng allowlist; deep link vào hồ sơ đã xóa trả
not-found thay vì mở form trống.

## Kiểm thử và bằng chứng

- Counterfactual deleted-edit: RED exit `1`, GREEN exit `0`.
- Focused/widget/API/propagation và golden đều exit `0`.
- Full Flutter regression và `flutter analyze --no-pub` exit `0`.
- Original-size visual review: `17/17 PASS`.
- Android API 35 large-text Pet Detail: build `0`, drive `0`, `2/2` screenshot.
- Lỗi Gradle `parent is null` được đóng bằng build integration APK qua `P:`
  subst, chạy `flutter drive` với prebuilt APK khi mapping còn active, rồi
  rollback mapping; `subst_after=0`.
- Production drift ngoài allowlist: `0`; A0 mismatch: `0/8`.

## Artifacts

- `output-evidence/ui-v033-v034-runtime/day-91/windows/day91-validation.json`
- `output-evidence/ui-v033-v034-runtime/day-91/windows/screenshots/manifest.json`
- `output-evidence/ui-v033-v034-runtime/day-91/android/android-pet-detail-device-subst.result.json`
- `output-evidence/ui-v033-v034-runtime/day-91/android/day91-pet-detail-large-text-android.png`
- `output-evidence/ui-v033-v034-runtime/day-91/android/day91-pet-detail-large-text-scrolled-android.png`

Hosted iOS compile/render và VoiceOver vẫn thuộc G4C, không được claim trong
Windows lane này.
