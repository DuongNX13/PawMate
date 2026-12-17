# Day 47 — Rescue interaction traceability matrix

Ngày chạy: 2026-07-27

## Phạm vi và oracle

Day 47 kiểm thử P2-05 đến P2-08 theo chuỗi Map → Comment → Status →
Discussion. Dữ liệu owner/viewer, thời gian, media, vị trí và phản hồi mạng đều
là fixture xác định; tọa độ chính xác và contact riêng tư không được render.

| ID | Rủi ro / state | Lớp kiểm thử | Evidence | Kết quả |
|---|---|---|---|---|
| D47-MAP-01 | permission denied | Provider/widget | `day44_rescue_map_feature_test.dart` | PASS |
| D47-MAP-02 | location timeout/offline fallback | Provider/widget | `day44_rescue_map_feature_test.dart` | PASS |
| D47-MAP-03 | marker ↔ selected sheet sync | Integrated widget | `day44_rescue_map_feature_test.dart` | PASS |
| D47-MAP-04 | compact viewport/text scale | Widget 320px/1.3 | `day44_rescue_map_feature_test.dart` | PASS |
| D47-MAP-05 | deep link/map route behind browse flag | Router/widget | `day44_rescue_map_feature_test.dart` | PASS |
| D47-MAP-06 | approximate area only | Semantics/widget | `day44_rescue_map_feature_test.dart` | PASS |
| D47-COMMENT-01 | authenticated send/idempotency | Provider/API | `day45_rescue_comment_feature_test.dart` | PASS |
| D47-COMMENT-02 | viewer/session boundary | Provider | `day45_rescue_comment_feature_test.dart` | PASS |
| D47-COMMENT-03 | network failure keeps draft | Provider/widget | `day45_rescue_comment_feature_test.dart` | PASS |
| D47-COMMENT-04 | media validation/upload retry | Provider/API | `day45_rescue_comment_feature_test.dart` | PASS |
| D47-COMMENT-05 | closed/deleted/empty states | Widget | `day45_rescue_comment_feature_test.dart` | PASS |
| D47-COMMENT-06 | keyboard inset/overflow | Widget | `day45_rescue_comment_feature_test.dart` | PASS |
| D47-STATUS-01 | owner-only one-way transition | Provider/API/widget | `day46_rescue_status_discussion_feature_test.dart` | PASS |
| D47-STATUS-02 | viewer cannot invoke source | Provider negative | `day46_rescue_status_discussion_feature_test.dart` | PASS |
| D47-STATUS-03 | stable idempotency retry | Provider | `day46_rescue_status_discussion_feature_test.dart` | PASS |
| D47-STATUS-04 | stale version must block blind retry | Provider concurrency | `day47_rescue_interaction_feature_test.dart` | **FAIL — RC-D47-001** |
| D47-DISCUSS-01 | ordered reply and parent link | Provider/widget | `day46_rescue_status_discussion_feature_test.dart` | PASS |
| D47-DISCUSS-02 | media/reply retry | Provider/API | Day 45/46 feature suites | PASS |
| D47-DISCUSS-03 | closed case read-only | Provider/widget | Day 45/46 feature suites | PASS |
| D47-DISCUSS-04 | keyboard-safe reply context | Widget | `day46_rescue_status_discussion_feature_test.dart` | PASS |
| D47-ROUTE-01 | status/discussion deep links | Router/widget | `day46_rescue_status_discussion_feature_test.dart` | PASS |
| D47-ROUTE-02 | production fail-closed | Router/config tests | Day 46 + config profile suites | PASS |
| D47-RESP-01 | 320×568, text scale 1.0 | Status + discussion widget | `day47_rescue_interaction_feature_test.dart` | PASS |
| D47-RESP-02 | 430×932, text scale 1.3 | Status + discussion widget | `day47_rescue_interaction_feature_test.dart` | PASS |
| D47-API-01 | read/write/status/comment contract | Jest routes/services/contracts | 6 targeted suites | **77 PASS, 1 FAIL — RC-D47-002** |
| D47-VISUAL-01 | P2-05..08 canonical 390 | Golden | Day 44/45/46 golden suites | PASS |

## Execution layers

| Layer | Kết quả quan sát |
|---|---|
| Day 47 focused file | `2 PASS, 1 FAIL` |
| Interaction focus + goldens | `41 PASS, 1 FAIL` |
| Full mobile | `491 PASS, 1 intentional skip, 1 FAIL` |
| Backend targeted API | `77 PASS, 1 FAIL` |
| Full backend | `238 PASS, 8 configured DB skips, 1 FAIL` |
| Flutter analyze | PASS, 0 issue |

Owner/viewer journeys được chạy ở lớp integrated provider/widget/router với
hai session fixture độc lập. Đây là observed deterministic integration, không
được báo cáo thành Android device proof.

## Day 47 decision

Test activity là `PASS_TEST_EXECUTION_WITH_DEFECT_FOUND`: mọi nhóm P0/P1 trong
scope đã chạy, không ẩn failure và hai finding đều có owner Day 48. G5 chưa
mở; Day 48 chỉ được sửa và retest `RC-D47-001` và `RC-D47-002`.
