# Day 14 - P1-03 Register và P1-04 OTP Verification

## Kết luận

`PASS` theo đúng scope BUILD của Day 14. P1-03 và P1-04 đã có validation,
submit, timer/resend, invalid/expired OTP, route và session transition thật;
không dùng timer hoặc session giả trong code production.

## Phạm vi đã hoàn thành

- P1-03 bắt buộc email, số điện thoại Việt Nam, mật khẩu và xác nhận mật
  khẩu; CTA chỉ bật khi dữ liệu hợp lệ và chặn submit lặp.
- Backend kiểm tra email tối đa 254 ký tự, mật khẩu 8-64 ký tự có chữ và số,
  số điện thoại 10-11 chữ số bắt đầu bằng `0`, duplicate email và lỗi theo
  field.
- Response đăng ký trả trạng thái xác minh, thời điểm OTP hết hạn sau 5 phút
  và thời điểm được gửi lại sau 60 giây.
- P1-04 dùng đồng hồ tuyệt đối, đồng bộ lại khi app resume, giữ OTP khi mã sai,
  xóa OTP sau resend và chuyển sang ST-17 khi mã hết hạn hoặc API trả
  `AUTH_017`.
- Session sau xác minh được lưu theo thứ tự atomic; lỗi bước sau rollback trạng
  thái active để không tạo phiên đăng nhập nửa vời.
- Router giữ đủ `email`, `registrationId`, `expiresAt`, `resendAt` khi chuyển từ
  Register sang OTP.
- Hình OTP dùng asset thật, CTA cố định và toàn bộ text người dùng là tiếng
  Việt có dấu.

## Bằng chứng

| Gate | Kết quả | Evidence |
|---|---|---|
| Mobile focused behavior/router | PASS 20/20 | `temp/proof/day14_20260714/day14-mobile-focused.log` |
| Backend focused auth | PASS 23/23 | `temp/proof/day14_20260714/day14-backend-focused.log` |
| Golden 390x844 | PASS 3/3 | `temp/proof/day14_20260714/day14-golden-verify.log` |
| Full mobile regression | PASS 149/149 | `temp/proof/day14_20260714/day14-full-mobile.log` |
| Full backend regression | PASS 16 suites / 81 tests | `temp/proof/day14_20260714/day14-full-backend.log` |
| Flutter analyze | PASS, 0 issue | `temp/proof/day14_20260714/day14-full-analyze.log` |
| Backend build + lint | PASS | `temp/proof/day14_20260714/day14-backend-build-lint.log` |
| Android Register -> OTP | PASS, HTTP 201 | `temp/proof/day14_20260714/emulator/day14-local-otp-clean.png`, `temp/proof/day14_20260714/local_backend/no-supabase-stdout.log` |

QA manifest đầy đủ: `temp/proof/day14_20260714/day14_qa.json`.

## Visual và runtime proof

- Figma live được đọc ở P1-03 native `382:87222` và P1-04 native
  `382:87248`; không mutate file Figma.
- Golden khóa ba trạng thái tại 390x844:
  - `mobile/test/visual/goldens/day14/p1-03-register-390x844.png`
  - `mobile/test/visual/goldens/day14/p1-04-otp-390x844.png`
  - `mobile/test/visual/goldens/day14/st-17-otp-expired-390x844.png`
- Emulator `PawMate_AVD` gọi backend qua `http://10.0.2.2:3000`, nhận HTTP
  `201`, mở đúng OTP và hiển thị cooldown từ 60 giây.
- Runtime proof dùng PostgreSQL/PostGIS portable thật. Launcher proof chỉ bỏ
  Supabase Auth đang không phân giải DNS; không sửa `.env.local`, không thay
  code production và không dùng in-memory user store.

## Ghi chú không chặn

- Supabase Auth public hiện trả lỗi DNS `ENOTFOUND` từ máy local. Đây là phụ
  thuộc ngoài ứng dụng; gateway mapping vẫn pass unit/API test. Day 15 sẽ giữ
  defect môi trường riêng nếu endpoint public tiếp tục không truy cập được.
- Figma Register không hiển thị ô xác nhận mật khẩu trong ảnh, trong khi SRS
  yêu cầu xác nhận. Implementation giữ ô này theo source of truth nghiệp vụ.
- Figma OTP mô tả SMS/điện thoại, nhưng API và SRS hiện xác minh email.
  Implementation hiển thị email để không mô tả sai hành vi thật.
- Commit nền là `4910aa0e9b811b05361650c8d3ea193ca70a0b7d`; worktree có thay đổi chưa
  commit nên SHA này không đại diện riêng cho build Day 14. Manifest Day 15 sẽ
  bổ sung worktree fingerprint.

## Sign-off

Day 14 đạt DoD: happy/negative paths pass, timer/session là behavior thật,
golden critical states pass và Android đã chứng minh Register -> OTP qua HTTP
thật. Có thể chuyển sang Day 15 để kiểm thử độc lập toàn cụm P1-01..P1-04.
