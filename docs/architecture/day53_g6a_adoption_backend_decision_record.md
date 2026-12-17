# Day 53 — G6A Adoption Backend Decision Record

- Ngày: 2026-07-28
- Technical gate: `PASS`
- Product semantics: `UNCHANGED_FROM_ADOPTED_SRS_V1.1`
- Quyết định: `G6A_PASS`

## Quyết định

Khóa backend Adoption hiện tại cho consumer UI Day 54-55 với bảy endpoint, bốn
mobile route và các rule auth/permission đã có trong API contract và Phase 2
route/data contract. Không tạo decision ID sản phẩm mới vì Day 53 không thay đổi
semantics đã được Product/BA adopt ở SRS v1.1.

## Cơ sở

1. Day 52 bàn giao `P0=0`, `P1=0`, `P2 product=0`.
2. Day 53 chạy lại 95/95 focused test và 331/331 full-backend test, không skip.
3. Fresh Supabase proof Day 50/51 PASS; cleanup còn 0 fixture trên 8 bảng.
4. Mười lăm critical artifact hash, bảy API endpoint và bốn mobile route không
   drift.
5. Build, ESLint, complexity, Prisma và production dependency audit đều PASS.
6. Protected verifier chỉ chấp nhận ledger cùng 12 after-hash đổi do Prettier,
   không rebaseline, không có production path mới và không đổi behavior.
7. Tám test PostgreSQL opt-in observed PASS trên runtime portable 17.9; cleanup
   sạch và runtime được dừng sau khi thu bằng chứng.

## Điều kiện reopen G6A

Reopen khi một trong các điều sau xảy ra:

- API/route/data/Prisma/migration hash thay đổi;
- auth hoặc participant boundary thay đổi;
- UI cần field/endpoint không có trong contract;
- xuất hiện P0/P1 hoặc cloud cleanup không còn bằng 0;
- Day 54 phát hiện contract mismatch có repro.

## Giới hạn

G6A không phê duyệt UI P2-09..12, push delivery hoặc realtime transport. Local
PostgreSQL là runtime kiểm thử theo nhu cầu, không phải dịch vụ luôn bật.
