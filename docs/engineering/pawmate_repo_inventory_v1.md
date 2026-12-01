# PawMate Repository Inventory v1

## 1. Tổng quan

| Khu vực | Stack | Quy mô quan sát được |
|---|---|---:|
| Mobile | Flutter 3.41.6, Riverpod 3.3.1, GoRouter 17.2.0 | 57 Dart source, 18 test, 14 asset |
| Backend | Fastify, TypeScript, Prisma, Supabase, Redis | 36 TypeScript source, 16 Jest test |
| Database | Prisma/PostgreSQL | 11 model, 0 migration directory |
| Source control | Git branch `main` | HEAD `4910aa0e9b811b05361650c8d3ea193ca70a0b7d` |

## 2. Mobile structure

Feature directories hiện có:

- `auth`, `onboarding`.
- `pets`, `profile`.
- `vets`.
- `health`, `reminders`, `notifications`.
- `rescue`.
- `community` chỉ có feature entry cũ; route `/community` vẫn tồn tại và phải được quyết định ở Day 8.

Router hiện có các route Auth, Pet, Vet, Health, Reminder, Notification, Community, Profile và Rescue. Bottom navigation/theme/shared primitives chưa được coi là final trước Day 9-12.

Các khoảng trống chính:

- Không có screen file Home độc lập; `/pets` đang đóng vai entry hiện tại và phải đối chiếu P1-07.
- Rescue mobile mới có `rescue_home_screen.dart`; chưa có P2-02..P2-08 hoàn chỉnh.
- Không có Adoption mobile module P2-09..P2-12.
- Không có Preferences/Privacy module P2-14..P2-16 hoàn chỉnh.
- Visual test hiện chỉ có Auth screenshot proof; chưa đủ golden/reference diff cho 32 màn.

## 3. Backend/API structure

Registered route modules:

- `health.ts`.
- `auth.ts`.
- `pets.ts`.
- `notifications.ts`.
- `vets.ts`.
- `web.ts`.

Service domains hiện có: Auth, Health, Notifications, Pets, Reminders, Reviews và Vets. Repository hiện có cho Auth user/session, Pet, Vet, Review, HealthRecord, Reminder và Notification.

Tìm kiếm trong `backend/src` và `backend/prisma/schema.prisma` không có implementation hit cho Rescue/LostCase, Adoption, Shelter Chat, Privacy Default hoặc Notification Preference. `phase2.contract.test.ts` là contract artifact untracked, không phải bằng chứng route/service/persistence đã tồn tại.

## 4. Database inventory

Prisma models hiện có:

`User`, `Session`, `Pet`, `Vet`, `VetService`, `Review`, `ReviewHelpfulVote`, `ReviewReport`, `HealthRecord`, `Reminder`, `Notification`.

Khoảng trống:

- Không có thư mục migration.
- Không có model Phase 2.
- Chưa có rollback/seed/index proof cho Rescue/Adoption/Chat/Preferences/Privacy.

Day 7 chỉ khóa contract. Migration implementation bắt đầu theo roadmap Day 34, sau Gate G4.

## 5. Auth/session, state và navigation

- Mobile Auth có API adapter và session store; các test OTP/session còn phải đóng ở Auth slice Day 13-16.
- Backend Auth dùng Supabase gateway, OAuth verifier, Prisma user store và Redis session store.
- Mobile state dùng Riverpod theo feature, chưa có một state ownership contract được khóa cho toàn app.
- Navigation dùng GoRouter; route `/community` và vai trò `/pets`/Home là decision bắt buộc ở Day 8.

## 6. Test inventory

Mobile có 18 test file, bao phủ một phần Auth, Pet, Vet, Health, Reminder, Notification, Profile, Rescue, accessibility và một Auth visual proof.

Backend có 16 Jest test file, bao phủ Auth, environment/infrastructure, persistence Phase 1, Pet, Health, Reminder, Review, Vet và một Phase 2 contract invariant artifact.

Baseline gần nhất trong execution ledger:

- Flutter analyze: pass.
- Flutter tests: 82 pass.
- Backend tests: 16 suites/74 pass.
- Backend build và lint: pass.

Các kết quả này không chứng minh Figma fidelity, full state coverage hoặc Phase 2 implementation.

## 7. Build, config và deploy

- Mobile: `pubspec.yaml`, `analysis_options.yaml`, Codemagic config.
- Backend: `package.json`, TypeScript/Jest/ESLint/Prettier config, Dockerfile.
- Runtime/deploy: `docker-compose.yml`, `render.yaml`, `fly.staging.generated.toml`.
- `.env.local` tồn tại nhưng không được đọc/in vào audit; chỉ `.env.example` được phép dùng làm contract tham khảo.

## 8. Rủi ro và action

| Rủi ro | Mức | Action |
|---|---|---|
| Figma plugin chưa kết nối | High cho visual work | Reconnect và verify node trước Day 9 |
| 33k+ untracked entry | High cho integration/commit hygiene | Dùng manifest; không bulk add/delete |
| 85 tracked modified chưa attribution chắc chắn | High | Review diff/test theo module trước integration |
| Không có Prisma migration và Phase 2 model | Critical cho Phase 2 | Khóa contract Day 7; implement theo Day 34+ |
| `/community` và Home ownership chưa khóa | High | Quyết định ở Day 8 |
| LF/CRLF warning | Medium | Chốt line-ending policy riêng, tránh mechanical churn |
| Visual proof chưa phải golden diff | High | Xử lý ở Day 9-12 |

## 9. Evidence

- [Machine-readable inventory](../../temp/proof/day6_20260713/repo_inventory.json), SHA-256 `5AA452E5CB76924765C243A844394972EEB7AEBDB62D3AD0326E987587109EE1`.
- [Toolchain versions](../../temp/proof/day6_20260713/toolchain_versions.txt).
- [Raw tracked file list](../../temp/proof/day6_20260713/git_tracked_files.txt).

## 10. Kết luận

Phase 1 có implementation đáng kể nhưng chưa thể coi là hoàn tất theo SRS/Figma mới. Phase 2 mới có một phần contract và Rescue Home candidate; backend persistence/API Phase 2 chưa tồn tại. Day 7 phải khóa contract trước bất kỳ Phase 2 UI/backend implementation mới nào.
