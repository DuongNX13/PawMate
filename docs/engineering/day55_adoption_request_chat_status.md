# Day 55 — P2-11 Adoption Request và P2-12 Shelter Chat

## Trạng thái

`PASS`

## Đã hoàn tất

- Route runtime `/adoption/:listingId/request` và
  `/adoption/chat/:threadId`, auth/deep-link fail closed.
- Request form dùng frozen contract, draft local theo user/listing, consent,
  duplicate/offline/idempotency và submitted handoff đúng thread.
- Shelter chat dùng participant API, message order/pagination, read warning,
  local draft, media upload/retry/remove, send retry và closed state.
- Chocomint + Be Vietnam Pro; compact CTA; Form/Semantics/SafeArea/IME;
  responsive và text scale 2.0 không overflow.
- Backend/schema/route-data hashes giữ nguyên.

## Bằng chứng

- QA: `docs/qa/adoption-ui/day55_adoption_ui_report.md`.
- Gate: `docs/qa/adoption-ui/day55_adoption_gate_matrix.md`.
- Test matrix: `docs/qa/adoption-ui/day55_adoption_ui_test_matrix.md`.
- Logs/coverage/APK: `output-evidence/day55/`.
- Exact owner-delta: `output-evidence/day55/governance/` và
  `output-evidence/day55/protected/`.
- Quiescent manifest:
  `output-evidence/day55/day55-evidence-manifest-validation.json`.

## Bước tiếp

Day 56 Adoption UI Feature Test đã sẵn sàng để mở. Day 55 không tự động triển
khai Day 56.
