# Day 81 — Contract reconciliation log

## Kết luận hiện tại

Contract và denominator đã được dựng lại từ SRS v1.2, Figma v0.33/v0.34 và
runtime live. Không dùng denominator 77/82/84 lịch sử.

- 42 screen/interaction families: 32 canonical + 10 detail.
- CTA denominator hiện tại: 169 row duy nhất; 163 `EXISTS`, 1 `PARTIAL`, 5
  `MISSING`.
- 28 contextual states: đủ ST-01..ST-24 và UX-25..UX-28; Figma proof tồn tại,
  runtime application giữ `PARTIAL` cho tới các TEST day theo owning screen.
- Responsive contract: 21 Full Responsive + 21 Proportional Scaling + 8 stress
  = 50 family/proof row, quy chiếu 113 Figma frames.

## Source precedence và bằng chứng

1. SRS Phase 1/2 v1.2 được đọc read-only. OfficeCLI đọc outline/detail thành
   công nhưng range `State_Coverage` lỗi thiếu `System.Private.Xml`; Excel COM
   fallback đọc read-only, không save workbook. Raw extract nằm tại
   `output-evidence/ui-v033-v034-runtime/day-81/windows/source/srs-readonly-extract.json`.
2. Router/feature flags live:
   `mobile/lib/app/router/app_router.dart`, `app_route_registry.dart`,
   `app_feature_availability.dart`.
3. Runtime screen/handler live dưới `mobile/lib/features/**`; Adoption backend
   routes ở `backend/src/routes/adoption.ts` và `adoption-chat.ts`.
4. Figma manifests: v0.33 R4 canonical 32, contextual states 28 và v0.34
   responsive 113.

## Reconciliation findings

### Rescue flag contract

- Default compile-time là `false/false`.
- `rescueCreate` luôn bị coerce thành `rescueBrowse && rescueCreate`; mode
  `false/true` không tồn tại.
- Ba mode hợp lệ: `false/false`, `true/false`, `true/true`.
- Direct/deep link khi flag tắt trả `FeatureUnavailableScreen`, không gọi API,
  không tạo dữ liệu giả, fallback `/rescue`.

### Rescue detail interactions

- DT-04 expanded/collapsed: runtime hiện render list trực tiếp; không có state
  collapse/expand hoặc handler tương ứng.
- DT-05 selected marker: `RescueMapPreview` vẽ marker bằng painter nhưng marker
  không selectable và không có selected-case card.
- CTA `Xem chi tiết` có route đích `/rescue/:caseId` nhưng entry selected-card
  còn thiếu, vì vậy là `PARTIAL`.
- DT-08 Report Review Sheet: runtime `Báo cáo tin` chỉ mở dialog thông báo tính
  năng gửi báo cáo sẽ mở ở bước kiểm duyệt tiếp theo. Submit-capable sheet trong
  SRS chưa tồn tại; không được dùng Vet review-report sheet để claim parity.

### Adoption lifecycle

- `/adoption`, `/adoption/:listingId`, request, requests và chat đều có route
  mobile live.
- Backend có list/detail/decision/request và chat GET/POST routes.
- Nhãn SRS `DESIGN_ONLY_PHASE2` vì vậy đã stale về implementation state; rollout
  production vẫn phải được đánh giá riêng, không suy ra từ route existence.

## Ambiguity và approval

Không còn ambiguity kỹ thuật P0/P1: mọi lệch đã có owner, status và recommended
contract. Tuy nhiên bốn decision có thay đổi behavior/documentation contract vẫn
chờ Product/BA/Tech Lead phê duyệt. Vì vậy Day 81 giữ `AWAITING_APPROVAL`, không
mở Day 82.

## Blocker evidence closure — 2026-08-27

- Flutter focused contract suite: 133 tests PASS, exit 0. Phạm vi gồm Rescue
  flags/fallback, router/auth, Rescue Home/Map/Detail và Adoption UI/API.
- Backend Adoption focused suite: 3 suites/27 tests PASS, exit 0.
- `D81-DEC-001`: fail-closed `false/false`, coercion `false/true -> false/false`
  và fallback `/rescue` đã được xác nhận bằng source + test.
- `D81-DEC-002`: mobile route và backend list/detail/request/chat đã được xác
  nhận live; nhãn SRS vẫn cần Product/BA chấp thuận trước khi sửa tài liệu.
- `D81-DEC-003`: DT-04/DT-05 được xác nhận `MISSING`; không có expand/collapse
  ở Rescue Home và marker preview chỉ mở full map, không chọn case.
- `D81-DEC-004`: DT-08 được xác nhận `MISSING`; runtime hiện chỉ có dialog thông
  báo, không có submit handler.
- Bảy deterministic evidence checks PASS. Bốn status đổi thành
  `EVIDENCE_PASS_APPROVAL_REQUIRED`; đây không phải approval và không làm Day 81
  PASS. Blocker kỹ thuật đã đóng, blocker governance còn nguyên.

## Approval closure — 2026-08-27

- User đã gửi exact token `D81=APPROVE_RECOMMENDED_001_004` sau khi scope
  Product/BA/Tech Lead được nêu rõ.
- Approval artifact chỉ áp dụng cho `D81-DEC-001..004`; không approve production
  rollout, không claim DT-04/DT-05/DT-08 đã implement và không claim iOS hoặc
  VoiceOver evidence.
- Decision table: 4/4 `APPROVED`. Decision evidence: 8/8 PASS. Contract
  validator: 16/16 PASS, pending decision = 0, `pendingDecisionIds=[]`.
- `D81-EXIT-20260827`: **PASS**. Day 82 được mở ở trạng thái `READY`.
