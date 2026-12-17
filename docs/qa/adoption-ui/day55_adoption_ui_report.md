# Day 55 — Adoption Request và Shelter Chat QA report

## Verdict

`PASS`

P2-11 và P2-12 đã đạt behavior, visual, coverage, router, contract, Android
build, exact owner-delta và quiescent evidence-manifest gate.

## Kết quả đã xác minh

- Request form: draft user/listing scoped; validation/consent; permission;
  duplicate; offline retry; submitted state và handoff đúng `threadId`.
- Chat: participant route; context fallback; reverse pagination; order/dedupe;
  read warning; closed state; body 1–1000; media tối đa 5; upload/send retry;
  draft giữ lại khi lỗi.
- Không dựng presence/realtime/shelter data giả; không đổi backend, Prisma,
  migration hoặc frozen API/route-data contract.
- Adoption + golden `113/113`; router `73/73`; Day55 golden `2/2`; full mobile
  `612 PASS`, `1 intentional skip`, `0 fail`.
- Line coverage: global `11832/14162 = 83.55%`; Adoption
  `2179/2303 = 94.62%`; tập file Day55 `1144/1244 = 91.96%`.
- Full analyze: 0 issue.
- Android APK: `167733567` bytes; SHA-256
  `FD491F92E2D31B13A72FCB2C32227FFE459DCFF14D74C2B4B43BC4EBEDBF74C8`.
- Exact owner-delta carry-forward, không rebaseline; protected verifier
  `PASS_WITH_APPROVED_OWNER_DELTA`.
- Evidence manifest băm ổn định hai lượt, không có active writer hay mismatch.

## First-failure preservation

- Lần focused coverage đầu tham chiếu nhầm tên golden Day54 và fail trước khi
  rerun đúng file; không được tính PASS.
- Widget assertion đầu tiên tìm notice ngoài vùng lazy ListView; test được sửa
  để cuộn/ensureVisible theo hành vi thật.
- Widget media fixture dùng async filesystem làm bounded virtual pump chưa đủ;
  test thêm real async drain, không dùng retry mù hoặc `pumpAndSettle` vô hạn.

## Residual risk

- Một skip có sẵn là logout integration cần local backend + seeded E2E account;
  không thuộc Adoption và không được tính PASS.
- Không có hosted iOS/device-install proof trong Day 55.
- OSV/cyclomatic tool không được cấu hình; không có claim mạnh hơn bằng chứng
  local.
- Chat không claim push/realtime presence; Day 55 chỉ thực thi API hiện có,
  manual refresh, pagination, send/retry và read state.
