# Day 43 — Rescue core fix, verify và integration

Ngày: 2026-07-23  
Implementation: `63a8036`  
Kết luận sản phẩm: **PASS**  
Kết luận G5B: **PASS trong product scope, kèm environment note minh bạch**

## Defect closure

`RC-D42-001` đã đóng. `completePublishedFlow()` chỉ xóa draft sau khi
`publish()` thành công; nhánh `RescueWriteApiException` và nhánh lỗi khác vẫn
giữ draft để retry theo `RESCUE_FINAL_CONTRACT.md`. `RescueInfoFormScreen`
invalidate `rescueHomeProvider` trước khi quay về Home để list/map preview đọc
lại dữ liệu.

## Verification

| Gate | Kết quả |
|---|---|
| Day 42 P1 focused retest | PASS — D42 list→detail và publish reset |
| Day 43 integrated list→create→publish→Home→list/map | PASS |
| Draft/process restart | PASS — flow mới sạch và ProviderContainer mới sạch |
| Rescue + router + Rescue goldens | `114 PASS`, fail `0` |
| Full mobile | `450 PASS`, `1 intentional skip`, fail `0` |
| Flutter analyze | PASS, 0 issue |
| Backend full Jest | `239 PASS`, `8 configured DB skips`, fail `0` |
| Backend build | PASS |
| Backend lint | PASS |
| Prisma schema validation | PASS |
| Android staging debug build | PASS; SHA-256 recorded in verification JSON |
| P0/P1 product defects | `0 / 0` |
| Protected paths | PASS with exact 50-path approved owner delta; no rebaseline |

## Evidence boundaries and residual risk

- `localhost:5432` không lắng nghe trong Windows lane; 8 test PostgreSQL
  integration opt-in vì thế là **configured but not executed**, không phải
  observed pass.
- Day 38 unchanged cloud-parity artifact chain vẫn là evidence hỗ trợ; Day 43
  không claim fresh Supabase write.
- Đây là environment note, không phải defect trong phần Rescue core đã thay
  đổi. Fresh live DB/cloud integration cần được chạy trong lane có PostgreSQL
  hoặc hosted DB test runner trước khi claim database execution riêng.
- Production flags vẫn `rescueBrowse=false`, `rescueCreate=false`. Staging
  profile mới dùng `true/true`.
- Comment/status/discussion vẫn fail-closed theo roadmap Day 45/46.
- VoiceOver vẫn thuộc G4C, không claim trong Windows lane.

## G5B decision

Core Rescue đã ổn định về product behavior và không còn P0/P1. G5B được chốt
`PASS_PRODUCT_SCOPE_WITH_ENVIRONMENT_NOTE`; việc thiếu local PostgreSQL test
execution được giữ nguyên như một giới hạn môi trường có định danh, không che
giấu trong số PASS.
