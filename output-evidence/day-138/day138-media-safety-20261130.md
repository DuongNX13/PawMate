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
- Đã deploy: commit 50fb9a4 lên main, Render live. 4 biến thể traversal trên production trả 404, /health 200.
- Sửa 30/11/2026 18:30: các lần kiểm trước gọi nhầm host pawmate-api.onrender.com. Host production đúng là pawmate-api-yteu.onrender.com (config/day129-rc.json); kiểm lại 4 biến thể trên host đúng đều 404, không lộ package.json, /health 200.
- Lưu ý: lần kiểm đầu (trước khi bản mới live) cũng trả 404, nên chưa chứng minh được production cũ từng bị khai thác qua đúng URL này.
- Repo chính: backend vẫn uncommitted; bản deploy commit trong worktree D:/pm129deploy.
