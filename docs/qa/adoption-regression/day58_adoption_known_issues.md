# Day 58 — Adoption Known Issues

G6 blocker: `NONE`.

Non-blocking, không được tính là PASS:

1. `D58-MOBILE-SKIP-01`: một logout integration baseline cần local backend và
   seeded account; ngoài Adoption.
2. `D58-PG-SKIP-01`: full backend mặc định skip 8 Rescue PostgreSQL opt-in
   tests. Adoption persistence được thay bằng fresh Supabase Day 50/51 proof và
   cleanup zero-row; G6A trước đó cũng đã quan sát 8/8 test này PASS.
3. `D58-IOS-HOSTED-01`: Windows lane không tạo hosted iOS/device proof mới.
4. `D58-HARNESS-WARN-01`: Phase 1 login golden phát warning tap ngoài viewport,
   nhưng assertion/golden và full suite vẫn PASS; không thuộc Adoption.

Không có approved P1. Open `P0/P1/P2 = 0/0/0`.

