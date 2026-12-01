# Day120 — Proportional Scaling 21 families

Ngày 19/10/2026. User yêu cầu thực thi Day120, không Day121.

## Entry và ranh giới

Day119 PASS đã xác minh 801 publication pins và source780 fingerprint khớp. Baseline mới `output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1/baseline.json` giữ544 exact preimages gồm production/mobile tests và ledger/roadmap. Không xóa hoặc thay evidence cũ.

## Inventory và intent

15 màn phụ: P1-01 Onboarding, P1-02 Login, P1-03 Register, P1-04 OTP, P1-06 Pet Create, P1-11 Write Review, P1-13 Add Health Event, P2-02 Rescue Create, P2-03 Rescue Info, P2-06 Comment, P2-07 Status, P2-11 Adoption Request, P2-14 Notification Preferences, P2-15 Privacy, P2-16 Account Controls.

6 interaction: DT-02 Pet Edit, DT-06 Reminder Editor, DT-07 Vet Review List, DT-08 Report Review, DT-09 Location Picker, DT-10 Adoption Filter.

Mỗi family có 360×800 và430×932, tổng42 endpoint rows; dùng production widget và fixture API/map/clock công khai. Đây không phải Android/iOS/native/real network proof.

## Design/scaling contract

- Giữ flow, IA, content và component anchor; không generate ảnh mới, không sửa palette/font/nav/shield.
- Giữ composition; width ràng buộc và wrap, media tỷ lệ/giới hạn, spacing/type theo token bảo thủ; không Transform.scale toàn màn, không thay text scale người dùng.
- Scroll vertical/IME là escape hatch; fixed CTA phải trong safe area, nav duy nhất sở hữu bottom inset khi có nav.
- Touch surface tối thiểu48dp, không đo nhầm glyph hoặc visual36dp thành vùng chạm.
- Test: ảnh đầu/cuối, geometry + CTA + nội dung/semantics, hai endpoint, keyboard/validation theo family có form. Long text/stress/native matrix lớn thuộcDay121–123; không tính screenshot như TalkBack proof.

## State/primitive contract

Reuse PawMateButton/TextField/FixedCtaBar, native scroll/modal/sheet, existing validation, error/loading/disabled/retry patterns. Endpoint dùng default/seeded production states; fixture dùng data đã khai báo, không gọi backend. Regression suite giữ state36refs/150bindings củaDay116, giữ skip backend logout hiện có là NOT_RUN. Không thay business/API/model/router/flags/backend/lockfile/SRS.

## Completion

42/42 endpoint rows + focused interaction/IME checks, full regression, analyze/debug build, fresh source hashes/byte counts, original-resolution visual SELF_CHECK, acceptance/provenance/cleanup riêng. Mọi defect giữ first failure và RED/GREEN counterfactual; không nâng gate khi thiếu oracle. Không mởDay121 trong lượt này.
