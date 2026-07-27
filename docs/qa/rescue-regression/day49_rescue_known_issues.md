# Day 49 — Rescue known issues và accepted boundaries

## Open defects

- P0: `0`
- P1: `0`
- P2/P3 trong Rescue scope: `0`

## Accepted boundaries, không phải product defect

1. Local PostgreSQL `localhost:5432` không lắng nghe, nên 8 opt-in persistence
   tests được ghi là configured skip. G5 dùng read-only parity chain vì ba
   schema/SQL hash vẫn trùng tuyệt đối với cloud proof Day 36/38. Bất kỳ drift
   nào sẽ bắt buộc chạy fresh cloud proof.
2. TomTom key không có trong test runner; Rescue Map dùng OSM fallback có
   attribution theo Day 44. Không ảnh hưởng permission/privacy/map selection.
3. Production Rescue flags vẫn `false/false` theo rollout contract. Staging
   `true/true` không phải production activation.
4. VoiceOver journeys thuộc G4C; Android semantics/TalkBack-related widget
   coverage và API34 device proof hiện có, nhưng không claim VoiceOver.
5. Backend Day 34–38 tiếp tục là dirty baseline lịch sử. Day 49 không gom các
   file ngoài exact allowlist vào commit.

Các boundary trên không che P0/P1 và không chặn G5 trong phạm vi roadmap hiện
tại.
