# Day 13 - P1-01 Onboarding và P1-02 Login

## Kết luận

`PASS` theo đúng scope Day 13. P1-01 và P1-02 đã có behavior thật cho
validation, draft/session, loading/error và route; không mở rộng sang xử lý
đăng ký/OTP của Day 14.

## Phạm vi đã hoàn thành

- P1-01 dùng primitive chung cho input/button, khôi phục và lưu draft local,
  validate tên/giống/tuổi, hỗ trợ chọn ảnh, chặn submit lặp và có hai outbound
  route `/auth/register` và `/auth/login`.
- P1-02 dùng primitive chung, validate email/mật khẩu, hiển thị loading/error,
  lưu session theo thứ tự secure store -> local active flag và rollback nếu bước
  sau thất bại.
- Lỗi `AUTH_006` đi tới OTP cùng email; đăng ký nhận email đã nhập qua query
  parameter nhưng không nhận mật khẩu.
- Heading và camera control được căn lại theo metadata/export v0.27; golden
  390x844 khóa P1-01 và trạng thái lỗi P1-02.

## Bằng chứng

| Gate | Kết quả | Evidence |
|---|---|---|
| Focused behavior | PASS 15/15 | `temp/proof/day13_20260714/day13-focused-tests.log` |
| Production router contract | PASS 3/3 | `temp/proof/day13_20260714/router-contract-tests.log` |
| Golden 390x844 | PASS 2/2 | `temp/proof/day13_20260714/golden-verify.log` |
| Full analyzer | PASS, 0 issue | `temp/proof/day13_20260714/full-analyze-final.log` |
| Full mobile regression | PASS 134/134 | `temp/proof/day13_20260714/full-mobile-tests-final.log` |
| Coverage | 73.15% line | `mobile/coverage/lcov.info` |
| Dependency graph | PASS | `temp/proof/day13_20260714/dependency-graph.log` |
| Android debug build | PASS | `temp/proof/day13_20260714/android-debug-build.log` |

QA manifest đầy đủ: `temp/proof/day13_20260714/day13_qa.json`.

## Visual proof

- `mobile/test/visual/goldens/day13/p1-01-onboarding-390x844.png`
- `mobile/test/visual/goldens/day13/p1-02-login-error-390x844.png`
- Source đối chiếu là export local v0.27 và node snapshot `382:87177`.
- Không phát hiện Flutter overflow trong focused, golden hoặc full regression.

## Ghi chú không chặn Day 13

- Figma MCP không kết nối tại thời điểm kiểm tra. Không có claim đối chiếu live;
  visual QA dùng source v0.27 đã khóa trong repo.
- Không có Android emulator active. APK build đã pass; runtime smoke trên emulator
  được thực hiện trong nhịp Auth Feature Test/Fix theo Day 15-16.
- Đường dẫn Knowledge Vault cấu hình trong rule không tồn tại trên máy hiện tại;
  các gate repo thực tế vẫn được chạy đầy đủ và lưu evidence.

## Sign-off

Day 13 đạt DoD và có thể chuyển sang Day 14 khi user yêu cầu. Day 14 vẫn giữ
`NOT STARTED`; không có business logic Register/OTP nào được nhận là hoàn thành
trong Day 13.
