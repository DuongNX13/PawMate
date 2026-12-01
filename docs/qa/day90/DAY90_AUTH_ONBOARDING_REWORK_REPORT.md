# Day 90 — Auth và Onboarding rework

## Kết luận

`D90-EXIT-20260828`: **PASS**.

P1-01..P1-04 dùng chung responsive geometry, giữ nguyên auth API/route/side
effects và tự nhường không gian cho form khi màn hình nhỏ hoặc IME mở. Không
file anchor, bottom navigation hay router nào thay đổi.

## Thay đổi triển khai

- Thêm `PawMateAuthLayout` làm nguồn geometry duy nhất cho onboarding/auth.
- P1-01: hero theo chiều rộng `220..310dp`, thu còn `128dp` khi IME mở; giảm
  decorative/form gap theo compact breakpoint để CTA xuất hiện sớm hơn.
- P1-02: hero `208..300dp`, thu còn `120dp` khi IME mở; title spacing thích ứng.
- P1-03: hero `176..224dp`, thu còn `112dp` khi IME mở; form gap thích ứng.
- P1-04: illustration `120..168dp`, thu còn `96dp` khi IME mở; content/code gap
  thích ứng, giữ bottom CTA và đầy đủ active/invalid/expired/resend states.
- Không tạo asset mới: bốn asset thú cưng hiện có đã đúng brand và focal point.

## Counterfactual

- RED: `counterfactual-red-onboarding-compact-hero`, exit `1`; pre-fix hero
  P1-01 tại `320x568` cao `334dp`, vượt contract `<=240dp`.
- GREEN: `counterfactual-green-onboarding-compact-hero`, exit `0`; post-fix
  hero cao `224dp`, không overflow.

## Kiểm thử

| Gate | Kết quả |
|---|---:|
| Baseline focused | PASS |
| Baseline golden | PASS |
| Focused widget/API/route/IME/a11y | 42/42 PASS |
| Day 90 golden | 20/20 PASS |
| Original-size visual review | 20/20 PASS |
| Full Flutter regression | 770 PASS, 1 skip |
| `flutter analyze --no-pub` | 0 issue |
| Production drift ngoài allowlist | 0 |
| A0 anchor/navigation hash mismatch | 0/8 |

Golden coverage gồm `320x568`, `360x800/844`, `390x844`, `412x915`,
`430x932`; widget stress có `320x568`, text scale `2.0` và IME `300dp` cho
Onboarding/Login/Register/OTP.

## Evidence

- Validation: `output-evidence/ui-v033-v034-runtime/day-90/windows/day90-validation.json`
- Screenshot manifest: `output-evidence/ui-v033-v034-runtime/day-90/windows/screenshots/manifest.json`
- Raw command logs/results: `output-evidence/ui-v033-v034-runtime/day-90/windows/`

## Ngoại lệ và rủi ro còn lại

- Hosted iOS compile/render và VoiceOver vẫn thuộc G4C, không được claim trong
  Windows lane này.
- Dedicated Android APK build, coverage và dependency/security audit không nằm
  trong Day 90 contract; Flutter tests đã compile toàn bộ test target nhưng
  không thay thế hosted/device proof.
