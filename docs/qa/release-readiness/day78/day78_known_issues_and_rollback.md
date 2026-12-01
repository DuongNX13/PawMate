# Day 78 — Known issues và rollback

## Known non-blocking boundaries

- Đây là internal Android RC certificate, không phải Google Play production/app-signing key. Play upload/rollout cần owner credential và một release authorization riêng.
- Rescue production flags giữ false/false; kill switch là rebuild/redeploy, không phải remote instant toggle.
- Flutter có 1 intentional skip và backend có 10 configured skip; chúng được ghi riêng, không tính là test PASS.
- Hosted iOS/real VoiceOver ở G4C, ngoài Android G8.

## Rollback

1. Không upload/phân phối hai artifact Day 78 nếu cần rollback; hashes trong report là deny/allow identity.
2. Revert đúng ba production changes theo Day 78 source baseline/addenda; không reset toàn dirty worktree.
3. Signing material ở `%LOCALAPPDATA%/PawMate/android-signing/day78`; giữ để tái tạo RC hoặc xóa riêng sau khi owner xác nhận không còn cần. Không copy keystore/password vào repo/evidence.
4. Không có migration, backend source hay production/cloud data mutation trong Day 78, nên rollback không cần DB action.
5. Rescue tiếp tục false/false; mọi activation sau này phải rebuild với gate riêng.
