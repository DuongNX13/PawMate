# UI-CC-2026-07-20 — Responsive visual review

Ngày review: 2026-07-21 (+07:00)

## Contract được so sánh

- Figma v0.29 full flow: `442:2`.
- Figma v0.30 responsive: `444:3050`.
- Chocomint: Mint `#95D5B2`, Brown `#5C3C25`, Light Beige `#E9F5DB`, Deep Green
  `#2D6A4F`, White `#FFFFFF`.
- Be Vietnam Pro; page title 28/36, section 20/28, app bar 18/24, card title
  16/24, body 14/20, meta 12/16, button 16/24 và compact action 14/20.
- Bottom nav 70 px; active pill 68 px; 5 tab giữ nguyên; semantic touch target
  tối thiểu 48 px.

## Viewport review

| Surface | 360×844 | 390×844 | 412×915 | 430×932 | Kết luận |
|---|---|---|---|---|---|
| Home / Golden adoption card | Reviewed | Reviewed | Reviewed | Reviewed | Ảnh, “Tìm nhà cho Golden”, meta, “NHẬN NUÔI”, “Xem thêm” đều đủ; không bị nav che. |
| Profile | Reviewed | Reviewed | Reviewed | Reviewed | Header/card/actions cân, không overflow. |
| Health timeline | Reviewed | Reviewed | Reviewed | Reviewed | Hero, vaccination title, status và date hiển thị đủ ở 360. |
| Foundation/nav/CTA | Tested | Tested | Tested | Tested | Label không tràn; compact CTA vẫn giữ hit target; Rescue icon đúng silhouette. |
| Auth keyboard/focus | Runtime proof | Golden/tests | Responsive tests | Responsive tests | Focus field không bị IME che; copy không tràn. |

Representative golden files:

- [Home 360](../../../mobile/test/visual/goldens/day19/p1-07-home-360x844.png),
  [Home 412](../../../mobile/test/visual/goldens/day19/p1-07-home-412x915.png),
  [Home 430](../../../mobile/test/visual/goldens/day19/p1-07-home-430x932.png).
- [Profile 360](../../../mobile/test/visual/goldens/day19/p1-16-profile-360x844.png),
  [Profile 412](../../../mobile/test/visual/goldens/day19/p1-16-profile-412x915.png),
  [Profile 430](../../../mobile/test/visual/goldens/day19/p1-16-profile-430x932.png).
- [Health 360](../../../mobile/test/visual/goldens/day27/p1-12-health-timeline-360x844.png),
  [Health 412](../../../mobile/test/visual/goldens/day27/p1-12-health-timeline-412x915.png),
  [Health 430](../../../mobile/test/visual/goldens/day27/p1-12-health-timeline-430x932.png).
- [Runtime keyboard proof](../../../output-evidence/ui-rework-2026-07-20/emulator-onboarding-keyboard-final.png).

## Trạng thái và accessibility

- Shared primitives giữ focus, disabled, loading và error semantics.
- Vet permission/map unavailable, auth/upload/error; Pet/Home empty/loading/error;
  Health/Reminder/Notification network/offline/draft/deep-link fallbacks vẫn có
  regression coverage.
- Button/field/nav targets tối thiểu 48 px; label CTA dài dùng scale-down/flex
  nhưng không mất nội dung.
- Không phát hiện horizontal overflow trong visual suite; các RenderParagraph
  assertions khóa các label Health quan trọng ở 360.

## Verdict

Manual review và automated proof thống nhất: P0 visual = 0, P1 visual = 0.
Implementation khớp contract Chocomint/compact đã khóa ở mức cần thiết để ký
addendum G4. Day 34 cloud/database là gate độc lập, không nằm trong verdict này.
