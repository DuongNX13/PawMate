# Phụ lục SRS v1.2: đăng ký tài khoản (30/12/2026)

Phụ lục này thay các dòng tương ứng trong `PawMate_SRS_Phase1_25-08-2026_v1.2.xlsx`. File xlsx giữ nguyên làm bản gốc. Hiệu lực khi PR chứa phụ lục này được chủ dự án duyệt.

## Thay đổi

| Màn, mục | SRS v1.2 ghi | Nay là |
|---|---|---|
| P1-03 Register, mục 5 «Số điện thoại» | Bắt buộc, 10-11 chữ số | Không bắt buộc. Để trống vẫn đăng ký được. Nếu nhập thì phải đúng định dạng số Việt Nam |
| P1-03 Register, điều hướng sau khi đăng ký | Chuyển sang nhập mã OTP | Chuyển sang màn chờ xác minh. Người dùng bấm liên kết trong email rồi quay lại đăng nhập |
| P1-04 OTP Verification, mục 3, 4, 5, 8 | Nhập mã 6 số | Không áp dụng cho đăng ký. Mã qua email vẫn dùng cho quên mật khẩu |

## Lý do

- PawMate không dùng số điện thoại để đăng nhập, xác minh hay gửi tin. Không bắt buộc thì thu ít dữ liệu cá nhân hơn.
- App và máy chủ đã chạy theo cột «Nay là». Phụ lục chỉ sửa tài liệu, không đổi code.

## Ca test liên quan

- TC-AUTH-021: đăng ký không gửi số điện thoại phải thành công (HTTP 201).
- TC-UI-011: màn chờ xác minh sau khi đăng ký.
