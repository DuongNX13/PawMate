# Day 41 — P2-04 Case Detail

Ngày thực hiện: 2026-07-23  
Branch: `feature/day40-rescue-create-20260723`  
Implementation commit: `2ba61ce`

## Kết quả

**PASS.** P2-04 đã dùng nguồn thật `GET /rescue/cases/:caseId`, render dữ liệu
public theo allowlist và khóa quyền theo `viewerPermissions`.

- Owner thấy action cập nhật trạng thái; viewer không thấy action owner-only.
- Permission thiếu từ server mặc định toàn bộ `false`, không mở quyền ngầm.
- Fixed CTA `Bình luận` chỉ xuất hiện khi `canComment=true`.
- Màn công khai không render số điện thoại, địa chỉ hoặc tọa độ chính xác.
- Optional behavior hint có thể vắng mặt mà không để khoảng trống/lỗi layout.
- Tin đã xóa/404 có trạng thái recoverable với `Thử lại` và `Quay lại`.
- Share chỉ sao chép deep link cùng dữ liệu public; report mở hướng dẫn an toàn,
  không giả lập một API report chưa có trong FinalContract.
- UI dùng Chocomint primitives, safe area, loading skeleton, text wrap và
  content-driven CTA.

## Verification

| Gate | Kết quả |
|---|---|
| API/model + owner/viewer/deleted/large-text widget | PASS `9/9` |
| Rescue + router + P2-04 golden focused | PASS `80/80` |
| Canonical golden `390x844` | PASS, đã review trực quan |
| Responsive `360x800`, text scale `1.3` | PASS, overflow `0` |
| Full mobile regression | PASS `447`, skip chủ đích `1`, fail `0` |
| `flutter analyze` | PASS, `0` issue |
| Android staging debug build | PASS |
| Protected-path verifier | PASS with exact approved owner delta; new paths `0`, rebaseline `false` |

APK: `output-evidence/day41/pawmate-day41-rescue-core-staging-debug.apk`  
Bytes: `194946747`  
SHA-256: `E80D0C7660851FCB8B08B224A0BD1920BA64C59D6B6A7C26E333E7C0573A79AB`

## Phạm vi còn khóa

- Production flags vẫn `false/false`; profile Day40 chỉ dùng staging/test.
- `/rescue/:caseId/comment` và `/rescue/:caseId/status` vẫn fail-closed cho tới
  đúng Day 45/46; Day 41 chỉ cung cấp entry theo quyền.
- VoiceOver vẫn thuộc G4C; Day 41 không claim iOS runtime mới.
