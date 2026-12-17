# Day 18 - P1-05 Pet List và P1-06 Pet Form

## Verdict

**PASS**. Day 18 đạt Definition of Done trong roadmap: danh sách tải lại sau khi tạo/cập nhật, draft được giữ khi rời form hoặc upload lỗi, validation chặn submit sai, và fixed CTA không đè nội dung tại các viewport đại diện.

Không còn blocker P0/P1. Day 19 có thể bắt đầu với P1-07 Home Screen và P1-16 Profile.

## Source of truth

| Scope | Source | Evidence |
|---|---|---|
| P1-05 Pet List | Figma v0.27 native `382:87277`, reference `382:87278` | [Figma exports](../../temp/proof/day18_20260715/figma/) |
| P1-06 Pet Form | Figma v0.27 native `382:87326`, reference `382:87327` | [Figma exports](../../temp/proof/day18_20260715/figma/) |
| Network/loading/empty/upload failure | ST-02 `382:88843`, ST-03 `382:88895`, ST-04 `382:88946`, ST-16 `383:89340` | [Source manifest](../../temp/proof/day18_20260715/day18_source_manifest.json) |
| Functional rules | SRS Phase 1 v1.0 và Day 17 Pet contract | [Pet contract](../architecture/pet_profile_data_contract.md) |

Figma chỉ được đọc để đối chiếu; Day 18 không mutate design.

## Implementation completed

- P1-05 có loading, error, empty và populated state; thumbnail hỗ trợ asset/network/local file với fallback.
- P1-05 giữ một entry point thêm thú cưng trong empty/list flow; không thêm FAB cam trùng chức năng.
- P1-06 dùng chung create/edit flow, prefill khi edit và quay lại đúng route consumer sau khi save.
- Form validation bao gồm tên, giống, ngày sinh, cân nặng, màu lông và microchip.
- Upload failure giữ pet vừa tạo/cập nhật và draft, không buộc user nhập lại.
- CTA được cố định bằng `PawMateFixedCtaBar`; icon save nằm sau label theo v0.27.
- Router có route canonical `/pets/:id/edit`; Pet Detail mở đúng edit flow.
- Ảnh pet Figma được đưa vào asset riêng, không dùng full-screen screenshot làm UI.

## Verification

| Gate | Result | Evidence |
|---|---:|---|
| Pet focused tests | 42/42 PASS | [pet_focused_final.log](../../temp/proof/day18_20260715/logs/pet_focused_final.log) |
| Day 18 state/widget/viewport tests | 15/15 PASS | [pet_day18_widget.log](../../temp/proof/day18_20260715/logs/pet_day18_widget.log) |
| Golden regression | 5/5 PASS | [golden log](../../temp/proof/day18_20260715/logs/pet_golden_verify_final.log), [golden images](../../mobile/test/visual/goldens/day18/) |
| Full mobile regression | 221 PASS, 1 intentional skip, 0 fail | [flutter_test_full_final.log](../../temp/proof/day18_20260715/logs/flutter_test_full_final.log) |
| Flutter analyze | 0 issue | [flutter_analyze_final.log](../../temp/proof/day18_20260715/logs/flutter_analyze_final.log) |
| Mobile line coverage | 5793/7606 = 76.16% | [lcov.info](../../mobile/coverage/lcov.info) |
| Backend regression | 17 suites, 92 tests PASS; build/lint/audit PASS | [backend logs](../../temp/proof/day18_20260715/logs/) |
| Android debug build | PASS, APK 191,010,455 bytes | [build log](../../temp/proof/day18_20260715/logs/flutter_build_apk_debug.log) |
| Android API 34 smoke | install/launch PASS; 0 fatal/ANR/unhandled | [Android proof](../../temp/proof/day18_20260715/android/) |

## Visual QA

- Golden P1-05 được khóa tại `390x844`.
- Golden P1-06 được khóa tại `360x844`, `390x844`, `412x915` và `430x932`.
- Viewport 360 stack các field để giữ touch target và không tràn text; viewport từ 390 trở lên dùng bố cục hai cột theo reference.
- Không ghi nhận CTA/nav overlap, text overflow hoặc layout exception trong widget/golden suite.
- Không claim pixel-perfect percentage: Figma reference và fixture runtime có nội dung/ảnh động khác nhau. Golden là regression baseline của implementation; Figma export là visual source để review định tính.

## Notes and next ownership

- Android smoke dùng clean install nên dừng ở onboarding. Day 20 Pet/Home/Profile Feature Test sẽ sở hữu feature-level Android E2E của add/edit/list refresh.
- Ba Knowledge Vault checklist được quy định trong global rule không tồn tại tại đường dẫn cấu hình trên máy. Day 18 đã bù bằng analyze, focused/full regression, coverage, backend build/lint/audit và Android smoke; đây không phải blocker của product.
- Day 19 phải reuse Pet provider/route contract hiện tại, không tạo data model thú cưng song song cho Home/Profile.

Machine-readable evidence: [day18_qa.json](../../temp/proof/day18_20260715/day18_qa.json).
