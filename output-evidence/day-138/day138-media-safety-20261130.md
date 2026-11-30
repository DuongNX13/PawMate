# Day 138 - Media pipeline an toàn dùng chung (30/11/2026)

## Lỗi tìm thấy (test đỏ trước khi sửa: 5/5 fail)
- GET /assets/pet-photos/..%2F..%2F/package.json trả 200 kèm nội dung package.json (đọc file ngoài thư mục ảnh, route không cần đăng nhập).
- Ảnh thú cưng và ảnh review nhận nội dung không phải ảnh nếu khai MIME ảnh.
- Ảnh thú cưng và ảnh review lưu nguyên EXIF/GPS.

## Sửa
- backend/src/infrastructure/image-upload-sanitizer.ts (mới): dùng chung sanitizeRescueMedia (magic bytes + xóa EXIF/XMP/text chunk).
- pet-service.ts, review-photo-storage.ts: gọi sanitizer, sai định dạng trả 400.
- pet-photo-storage.ts: readLocalPetPhoto chỉ nhận segment an toàn và đường dẫn nằm trong thư mục gốc, sai thì 404.
- routes/pets.ts: thêm X-Content-Type-Options: nosniff.
- Fixture PNG 1x1 trong 3 test cũ có CRC sai, đã thay bằng PNG hợp lệ.

## Kết quả
- tests/day138-media-safety.test.ts: 5/5 pass.
- Toàn bộ backend: 63 suite pass, 616 test pass, 10 skip, 0 fail.
- tsc --noEmit sạch, eslint các file đổi sạch.

## Chưa làm
- Chưa deploy lên Render; production vẫn còn lỗi đọc file cho tới khi deploy.
- Backend chưa commit (theo quyết định trước đó của chủ dự án).
