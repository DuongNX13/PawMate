# Day113 — Traceability và availability/kill-switch

Các dòng 1–15 giữ yêu cầu Day112; bằng chứng mới là production widget/provider/API/service/repository tests, không được gọi là Android thật. Dòng16 giữ nguyên device gate D112 tại phiên bản lịch sử; không chuyển PASS đó sang APK/source mới. Day113 là reconciliation/critical smoke, không thay Day122/123 device/platform gate.

| Nhóm Day112 | Proof Day113 hiện tại | Ranh giới |
|---|---|---|
| 01 Filter draft/atomic apply | adoption_deck_provider + day54_adoption_ui; mobile-focused | Widget/provider |
| 02 Filter→profile | day54_adoption_ui + router registry; full mobile | Widget/router |
| 03 Profile→request | day55_adoption_request_chat + backend adoption.routes | Widget/API inject |
| 04 Duplicate request | adoption.service + adoption-backend.feature | Business service/API inject |
| 05 My Requests→Chat | day72_my_adoption_requests screen/provider | Widget/provider |
| 06 Deleted/expired listing | day54_adoption_ui + adoption-backend.feature | Recovery contract |
| 07 Adopter chat | day55_adoption_request_chat/provider + adoption-backend.feature | Synthetic in-process |
| 08 Shelter chat | adoption-backend.feature two-participant ordering/unread | Server role contract, not new native UI |
| 09 Outsider/read/send/read-cursor denial | adoption-chat service/repository + adoption-backend.feature | Denial before mutation/storage; no cloud |
| 10 Ordering/unread/idempotent retry | day55 provider/API + adoption-backend.feature | User-result/state oracle |
| 11 Request IME | day55 widget states, 320×568 scale2.0 | Simulated viewInsets, not system IME |
| 12 Chat IME | day55 widget states + day55 golden | Simulated viewInsets/semantics |
| 13 Offline request draft | day55 request/provider tests | Controlled network failure |
| 14 Offline chat draft | day55 chat/provider tests | Controlled network failure |
| 15 Privacy/preferences propagation | day59–62 preference tests, Chat/Rescue consent + backend preference service/routes | Persist/reopen/conflict/fail-closed |
| 16 Android multi-role/a11y parity | D112 immutable gate/manifest, history only; Day113 current canonical goldens/large-text widgets | No new native proof; changed security media consumers invalidate bare APK equivalence |

## P2A screen/route/component mapping

P2-09 Adoption Swipe Deck → P2-10 Adoption Profile → P2-11 Request → DT My Adoption Requests → P2-12 Shelter Chat. P2-13 Health Hub, P2-14 Notification Preferences, P2-15 Privacy Defaults, P2-16 Profile Controls reuse current shared components. Screen ownership is the live router registry; four Preferences endpoints checked by `day59-contract-compatibility.cjs`.

## Availability và kill-switch oracle

- Adoption: signed `D58-EXIT-20260729`, `G6 SIGNED`; D108 entry explicitly production-approved/no new kill switch. Do not invent an Adoption flag or change route behavior in a no-product-change lane.
- Rescue: AppFeatureAvailability defaults false/false, create requires browse. Full mobile includes registry matrix and `disabled Rescue routes fail closed without showing case data`; backend `rescue.feature-flags.test.ts` proves 503 before auth/quota/service, and adoption_chat upload remains available with Rescue create off.
- Participant/revoke, no-store, cleaned private object missing404 versus generic400/403/429/503 are fresh backend focused assertions plus unchanged-source Day137 private provider proof. No cloud call here.

## Defect và source reconciliation

Day112 product P0/P1=0. Source D112→current has 38 changed files from completed security lane; Day113 baseline matches D137 source-candidate-9 non-document pins. Exact source/build/test/lockfile matching permits reuse of D137 backend604, DB10 and current security proof, not blanket reuse of D112 Android. No RED/GREEN product claim without a product fix.
