# PawMate v0.29 Chocomint UI Rework Impact

Generated: 2026-07-20

## Kết luận

Thay đổi UI không buộc làm lại toàn bộ Day 1-34.

- `MUST REWORK`: 10 Day — `9, 10, 13, 14, 18, 19, 23, 24, 27, 28`.
- `MUST REVALIDATE`: 14 Day — `6, 11, 12, 15, 16, 20, 21, 25, 26, 29, 30, 31, 32, 33`.
- `UNAFFECTED`: 10 Day — `1, 2, 3, 4, 5, 7, 8, 17, 22, 34`.

Day 34 là backend persistence/migration nên không phải rework vì palette/nav. Day 34 vẫn `IN PROGRESS` theo ledger hiện tại và vẫn phải đóng cloud migration/postflight riêng; redesign không biến blocker backend thành PASS.

## Cách hiểu trạng thái

- `MUST REWORK`: artifact production hoặc visual baseline của Day đã thay đổi trực tiếp.
- `MUST REVALIDATE`: không mặc định sửa code; phải rerun test/gate trên baseline mới và chỉ fix nếu có defect.
- `UNAFFECTED`: không thay đổi output kỹ thuật của Day. PASS lịch sử vẫn giữ nguyên.

## Matrix Day 1-34

| Day | Phân loại | Hành động sau redesign |
|---:|---|---|
| 1 | UNAFFECTED | Source audit lịch sử không đổi; không mở lại. |
| 2 | UNAFFECTED | Reuse audit không đổi về route/data; cập nhật chỉ khi audit implementation mới phát hiện trùng lặp. |
| 3 | UNAFFECTED | Contract/navigation/state lịch sử không đổi. |
| 4 | UNAFFECTED | Đây là baseline lịch sử `PARTIAL`; ownership thực tế của design-system/app-shell đã chuyển sang Day 9-12. |
| 5 | UNAFFECTED | Auth/Phase 2 artifact lịch sử không đổi; UI thực tế được xử lý ở Day 13-16 và Day 39+. |
| 6 | MUST REVALIDATE | Source lock/change-control phải ghi v0.29/v0.30 là visual source mới, nhưng không cần chạy lại inventory toàn repo. |
| 7 | UNAFFECTED | API/data contract không đổi. |
| 8 | UNAFFECTED | Route, state, permission và traceability logic không đổi. |
| 9 | MUST REWORK | Thay color tokens, semantic mapping và nav metrics; cập nhật token/component contract. |
| 10 | MUST REWORK | Sửa shared BottomNav/app shell và visual harness; regenerate baseline primitives. |
| 11 | MUST REVALIDATE | Rerun foundation widget/semantics/golden ở 390 và 360/412/430. |
| 12 | MUST REVALIDATE | Rerun G2 integration; chỉ sửa nếu Day 11 sinh defect. |
| 13 | MUST REWORK | Port P1-01 Onboarding và P1-02 Login sang Chocomint/compact baseline. |
| 14 | MUST REWORK | Port P1-03 Register, P1-04 OTP và state liên quan. |
| 15 | MUST REVALIDATE | Rerun Auth functional/negative/visual/a11y suite. |
| 16 | MUST REVALIDATE | Rerun Auth full integration/gate; fix khi có regression. |
| 17 | UNAFFECTED | Pet DTO/API/provider contract không đổi. |
| 18 | MUST REWORK | Port P1-05 Pet List và P1-06 Pet Form; kiểm tra fixed CTA/nav. |
| 19 | MUST REWORK | Port P1-07 Home và P1-16 Profile, shared shell và nav. |
| 20 | MUST REVALIDATE | Rerun Pet/Home/Profile visual/viewports và journey. |
| 21 | MUST REVALIDATE | Rerun integration gate và selected-pet regressions. |
| 22 | UNAFFECTED | Vet contract/location/map foundation không đổi. |
| 23 | MUST REWORK | Port P1-08 Vet Map và P1-09 Vet List. |
| 24 | MUST REWORK | Port P1-10 Vet Detail và P1-11 Review, gồm CTA/fixed CTA. |
| 25 | MUST REVALIDATE | Rerun Vet journey, visual và accessibility. |
| 26 | MUST REVALIDATE | Rerun Vet integration/gate; fix khi có regression. |
| 27 | MUST REWORK | Port P1-12 Health Timeline và P1-13 Add Health Event. |
| 28 | MUST REWORK | Port P1-14 Reminder Calendar và P1-15 Notification Center. |
| 29 | MUST REVALIDATE | Rerun Health/Reminder/Notification module/E2E/visual suite. |
| 30 | MUST REVALIDATE | Rerun G3C cross-module integration và visual proof. |
| 31 | MUST REVALIDATE | Chạy lại full 16-screen visual/responsive/a11y với v0.29/v0.30. |
| 32 | MUST REVALIDATE | Chạy lại full regression, journey và evidence index sau UI change. |
| 33 | MUST REVALIDATE | Tạo addendum G4 và ký lại visual baseline; không xóa sign-off lịch sử. |
| 34 | UNAFFECTED | Rescue schema/migration/repository vẫn đúng scope backend; giữ `IN PROGRESS` cho đến khi cloud postflight đạt. |

## Implementation surface hiện tại

Live repo cho thấy các điểm trung tâm cần đổi trước:

- `mobile/lib/app/theme/app_tokens.dart`: palette cũ vẫn dùng `#B54D1D/#953604`; `bottomNavHeight` đang là 88 px, trong khi baseline mới cần shell 70 px và active pill 68 px. `buttonHeight` và `minTouchTarget` hiện là 48 px, nên phải giữ.
- `mobile/lib/app/theme/app_theme.dart`: ColorScheme, input/button/chip/theme semantics.
- `mobile/lib/core/widgets/pawmate_bottom_nav.dart`: shell và active item hiện dùng cùng `bottomNavHeight`; cần tách hai metric 70/68.
- `mobile/lib/core/widgets/pawmate_fixed_cta_bar.dart` và `pawmate_button.dart`: revalidate semantic colors, focus/disabled/loading/error; không giảm touch target.
- Feature screens ở các Day `13,14,18,19,23,24,27,28`: thay direct/custom styling còn lệch token.
- `mobile/test/visual`: hiện có 43 PNG baseline; palette toàn app làm chúng thay đổi và cần regenerate + human approval.

## Thứ tự thực hiện đề xuất

1. Rework Day 9-10: token, semantic colors, bottom-nav metrics, primitives và golden harness.
2. Revalidate Day 11-12 để khóa foundation mới.
3. Rework/retest theo module: Day 13-16, 18-21, 23-26, 27-30.
4. Rerun Day 31-32 và tạo addendum Day 33/G4.
5. Day 34 backend có thể tiếp tục song song; các Day UI Phase 2 từ Day 39 trở đi phải triển khai trực tiếp theo v0.29/v0.30, không theo v0.27.

## Sign-off rule

- Không đổi các row `PASS` lịch sử thành `FAIL`; thêm change-control evidence mới.
- Không coi screenshot mới là implementation proof khi code Flutter chưa đổi.
- Không mở Day 39 UI trước khi Day 33 visual addendum được ký.
- Figma source of truth mới: [v0.29 full flow](https://www.figma.com/design/zPyYIN058igxtbj44G30o8/Pawmate-Desgin?node-id=442-2) và [v0.30 responsive core](https://www.figma.com/design/zPyYIN058igxtbj44G30o8/Pawmate-Desgin?node-id=444-3050).

Design evidence: [v0.29/v0.30 Chocomint status](../design/pawmate-devmode-v029-v030-chocomint-compact-status.md).

## Comment-fix closure 2026-07-20

Comment-fix đã hoàn tất ở Figma và không làm thay đổi ma trận Day:

- `MUST REWORK` vẫn là `9, 10, 13, 14, 18, 19, 23, 24, 27, 28`.
- `MUST REVALIDATE` vẫn là `6, 11, 12, 15, 16, 20, 21, 25, 26, 29, 30, 31, 32, 33`.
- `UNAFFECTED` vẫn là `1, 2, 3, 4, 5, 7, 8, 17, 22, 34`.

Evidence mới: exact v0.27 Rescue shield đã thay paw glyph trên 42 nav; Golden card đã sửa ở 4 frame; typography 448/448, field 40/40, button/CTA 132 nhóm và chip 62 nhóm đã được căn/chốt. Structural scan ghi nhận 0 visible text vượt biên ngang; hai text dưới fold là continuation có chủ đích. Snapshot rollback `447:4266` vẫn byte-identical với source backup (SHA-256 `F2EB1A658B56CFD6ADB079C21E14A9675CA6C05720C5A10A3ABABC1735F1D045`).

Day 34 không bị kéo sang rework: đây vẫn là backend schema/migration/repository và đang `IN PROGRESS`; blocker cloud migration/postflight phải được đóng độc lập. Figma proof không được dùng thay cho Flutter runtime/golden/a11y proof.
