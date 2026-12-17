# Day 16 - Auth Fix, Verify and Integration

## Kết luận

Day 16 đóng hai lỗi P0 của Day 15 trên source và runtime hiện tại:

- `D15-AUTH-001`: session thiếu, hết hạn hoặc đã bị revoke không còn mở được
  route bảo vệ.
- `D15-AUTH-002`: toàn bộ route ngoài Auth/Onboarding dùng chung auth guard;
  guest deep-link được đưa về Login và giữ `returnTo` nội bộ hợp lệ.

Review độc lập Sol xhigh kết luận `PASS_WITH_NOTES`, không còn P0/P1 và khuyến
nghị G3 `PASS`.

## Thay đổi chính

### Mobile session boundary

- `AuthSessionCoordinator` tuần tự hóa thao tác session, đọc secure storage,
  kiểm tra hạn access/refresh token và dùng signed-out tombstone bền vững.
- Mỗi process mới phải refresh với server một lần trước khi tin session lưu cục
  bộ. Session bị revoke không thể khôi phục chỉ nhờ token còn hạn.
- Lỗi storage/validation tại auth boundary fail closed: UI xem user là signed
  out và không mở route/API bảo vệ.
- `AuthSessionInterceptor` gắn access token hiện hành, dừng request trước network
  khi không có session và chỉ refresh/retry một lần sau response `401`.

### Router và return route

- `GoRouter.redirect` bảo vệ mọi route không thuộc tập public Auth/Onboarding.
- Router refresh khi session được refresh, hết hạn hoặc bị clear.
- `returnTo` chỉ nhận path nội bộ; chặn URL tuyệt đối, protocol-relative,
  backslash và slash/backslash được percent-encode; route Auth/launch/onboarding
  không được dùng làm destination sau đăng nhập.

### Backend revocation boundary

- Access JWT mang claim `sid` của server session.
- `verifyAccessToken` kiểm tra session tồn tại, đúng user, chưa revoke và chưa
  hết hạn trước khi cho phép API bảo vệ.
- Logout-all revoke toàn bộ session của user; refresh token và access token cũ
  đều bị từ chối.
- Redis tạo session, rotate refresh token và revoke dùng Lua atomic. Hai refresh
  cùng token chỉ có một winner; refresh không thể ghi đè session đã bị logout.
- Giới hạn `maxActiveSessions` được áp dụng nguyên tử khi tạo session mới, không
  chạy lại khi refresh session hiện hữu.

## Kết quả kiểm thử

| Gate | Kết quả | Evidence |
|---|---:|---|
| Auth/Router/Profile focused | 68/68 PASS | `temp/proof/day16_20260715/auth-focused-final2.log` |
| Full mobile + coverage | 194 PASS, 1 integration skip có chủ đích | `temp/proof/day16_20260715/full-mobile-coverage-final3.log` |
| Flutter analyze | 0 issue | `temp/proof/day16_20260715/flutter-analyze-final3.log` |
| Full backend + coverage | 16/16 suite, 85/85 test PASS | `temp/proof/day16_20260715/full-backend-coverage-final3.log` |
| Backend build | PASS | `temp/proof/day16_20260715/backend-build-final3.log` |
| Backend lint | PASS | `temp/proof/day16_20260715/backend-lint-final3.log` |
| Production dependency audit | 0 vulnerability | `temp/proof/day16_20260715/backend-production-dependency-audit-final3.log` |
| Redis atomic store proof | PASS | `temp/proof/day16_20260715/redis-session-atomic-proof.log` |
| Auth service + Redis concurrency proof | PASS | `temp/proof/day16_20260715/auth-service-redis-concurrency-proof.log` |
| Real client/server logout integration | PASS | `temp/proof/day16_20260715/auth-client-server-logout-integration-final4.log` |
| `git diff --check` | PASS; chỉ có cảnh báo LF/CRLF hiện hữu | `temp/proof/day16_20260715/git-diff-check-final.log` |

Coverage chi tiết nằm tại
`temp/proof/day16_20260715/day16_coverage_summary.json`:

- Mobile toàn bộ: `75.33%` line.
- Mobile Auth + Router + Onboarding: `76.45%` line.
- Backend toàn bộ: `84.19%` line.
- Backend Auth service: `87.44%` line.
- Redis Auth session store: `93.75%` line.

## Android API 34 smoke

APK debug đã được kiểm tra asset trước khi cài:

- SHA-256: `4930A42045EC32C5DBA225B24DA4A44CD3FA1A2414ECF932D5BFF30B4619547E`.
- Kích thước: `164,689,891` bytes.
- Có `stretch_effect.frag`, `ink_sparkle.frag`, `AssetManifest.bin` và font
  Be Vietnam Pro.

Kết quả emulator:

1. Guest mở initial protected route `/profile` được redirect tới Login.
2. Login qua PawMate backend thật mở Profile.
3. Cold restart xác thực lại session với server và khôi phục Profile.
4. Logout hiển thị đúng action, gọi server một lần và về Login.
5. Cold restart sau logout vẫn ở Login; không phát sinh refresh ngoài dự kiến.
6. Logcat có `0` fatal, ANR hoặc missing-asset error.

Machine-readable proof:
`temp/proof/day16_20260715/android/day16-final2-emulator-summary.json`.

## Ghi chú môi trường

- Sau `flutter clean`, Windows chưa bật Developer Mode nên `flutter pub get` có
  thể bị chặn bởi plugin symlink. Bản proof được rebuild hợp lệ qua path không
  dấu cách với `flutter build apk --debug --no-pub`; đây là workaround môi
  trường, không phải lỗi Auth.
- Supabase public hostname vẫn không resolve ở máy local. Android proof dùng
  PawMate backend + Prisma/PostgreSQL local, không thay production source bằng
  in-memory user store.
- Ba checklist Knowledge Vault được rule chung tham chiếu không tồn tại tại máy;
  repo gates ở trên được dùng làm bằng chứng thay thế và khoảng trống này được
  báo rõ, không coi như đã chạy.

## Review độc lập

Sol xhigh đã đọc trực tiếp implementation, caller và regression tests sau bản
sửa concurrency:

- Verdict: `PASS_WITH_NOTES`.
- P0/P1: `0/0`.
- `D15-AUTH-001`: `CLOSED`.
- `D15-AUTH-002`: `CLOSED`.
- G3 recommendation: `PASS`.

P2 được ghi nhận, không chặn G3:

1. Theo dõi kích thước Redis user-session index vì session đã revoke được giữ
   tới khi session key hết TTL.
2. Nếu chuyển từ Redis standalone sang Redis Cluster, phải review hash-tag và
   cross-slot cho các Lua script nhiều key.
3. Source manifest phải được tái tạo sau mọi cập nhật source/evidence cuối.

## Delivery

Đây là working-tree delivery. Không stage, commit, merge hoặc revert thay đổi
khác của user. Source manifest cuối được lưu tại
`temp/proof/day16_20260715/day16_source_manifest.json`.
