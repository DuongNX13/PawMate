# Day 88 — Five-anchor navigation và visual TEST

## Kết quả

**BLOCKED — `D88-VIS-001`.** Gate kỹ thuật PASS và production drift bằng `0`,
nhưng Day 88 không thể PASS vì Profile `360×844` còn một lỗi ngắt email không tự
nhiên. Design/Product approval vẫn `PENDING` và không được tự suy diễn.

## Gate đã thực thi

| Gate | Kết quả |
|---|---:|
| Focused widget + text scale 2.0 | 87/87 PASS |
| Navigation/branch/reselect/deep-link/back | 88/88 PASS |
| Five-anchor golden comparison | 34/34 PASS; 0 mismatch |
| Full Flutter regression | 768 PASS, 1 skip |
| `flutter analyze --no-pub` | exit 0, 0 issue |
| Production baseline/current | 396/396 |
| Added/removed/modified production file | 0/0/0 |
| Screenshot review | 14 PASS, 1 FAIL |
| Design/Product approval | PENDING |

## Visual review

- 15 artifacts: năm anchor × `360/390/430`.
- 11 artifacts byte-identical với ảnh Day 86/87 đã duyệt original-size; lineage
  được khóa bằng SHA-256.
- Bốn artifact `360×844` được đọc trực tiếp. Home, Vet và Health PASS; Profile
  FAIL vì email bị ngắt sau dấu chấm trước `com`.
- Health giữ hàng chip cuộn ngang có chủ đích; phần chip kế tiếp hé lộ không phải
  overflow hoặc text collision.
- Không phát hiện bottom navigation drift, CTA bị che, ảnh mất focal subject hoặc
  content collision ngoài finding Profile nêu trên.

## Navigation và CTA

- Năm shell branch giữ lịch sử child; đổi tab restore đúng branch.
- Reselect active tab pop về root và scroll primary content về đầu.
- Android root back trả system exit path; full-screen page dùng Material.
- iOS route contract dùng `CupertinoPage` có swipe-back trong widget proof; đây
  không phải hosted iOS compile/render proof.
- CTA/handler matrix không có enabled CTA thiếu handler hoặc destination.

## Phạm vi và quyết định

- Day 88 là `TEST_READ_ONLY`; không sửa production để che finding.
- Day 89 cần sửa riêng account-card text layout của Profile theo allowlist, cập
  nhật golden, chạy lại five-anchor suite, rồi xin Design/Product approval trước
  khi khóa `A0-ANCHORS`.
- Hosted iOS compile/render và VoiceOver vẫn thuộc G4C Day 118–124.

## Evidence

- Validation: `output-evidence/ui-v033-v034-runtime/day-88/windows/day88-validation.json`.
- Screenshot manifest: `output-evidence/ui-v033-v034-runtime/day-88/windows/screenshots/manifest.json`.
- Screenshot diff: `output-evidence/ui-v033-v034-runtime/day-88/windows/day88-screenshot-diff.json`.
- Production drift: `output-evidence/ui-v033-v034-runtime/day-88/windows/day88-production-drift.json`.
- CTA matrix: `docs/qa/day88/DAY88_CTA_HANDLER_MATRIX.md`.
- Defect ledger: `docs/qa/day88/DAY88_DEFECT_LEDGER.md`.

