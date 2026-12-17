# Day122 — Kế hoạch đóng blocker Android responsive và TalkBack

Ngày lập: 20/10/2026. Trạng thái: PLAN_READY, chưa chạy chiến dịch mới. Đây là plan khôi phục có điểm kết thúc, không phải thay đổi scope roadmap.

## Objective

Hoàn tất nghiệm thu Day122 theo contract gốc: 113 responsive rows đã thực thi và review đầy đủ; 7/7 critical TalkBack journeys đạt trên Android thật trong emulator; native permission/IME/Back/insets có oracle; không fatal/ANR hoặc visual P0/P1; provenance và cleanup hợp lệ. Chỉ sau Day122 PASS mới xem entry Day123, không tự triển khai Day123 trong lượt lập plan.

## Original Request

“lên plan xử lý blocked của Day122”.

## Intake Summary

- Input shape / goal kind: recovery.
- Audience: chủ sản phẩm PawMate và người tiếp tục thực thi lane Android.
- Authority: requested cho lập kế hoạch; không phải yêu cầu chạy emulator hoặc sửa production trong phiên này.
- Proof type: test, source-backed artifact và gate decision.
- Completion proof: acceptance validator PASS + provenance/cleanup validator PASS + gate addendum Day122 PASS theo tiêu chí gốc.
- Likely misfire: tạo thêm harness/report nhưng không hoàn tất 96 dòng visual, 7 journeys và permission; hoặc làm xanh gate bằng cách xóa lỗi/đổi denominator.
- Blind spots: generic scroll chọn sai panel; ảnh endpoint thiếu middle content; QA entry bypass feature flags bị hiểu thành production flow; service enabled không phải TalkBack action proof; logcat ring buffer không phủ cả hành trình; P2 chưa chốt severity tạo vòng chờ TEST→FIX.
- Existing plan facts: Day122 TEST không sửa production; Day123 iOS TEST sau Day122; Day124 FIX/RETEST các lỗi Day122–123; giữ nguyên gate/evidence lịch sử, nav và Rescue shield.
- Mặc định: file board trong repo, không dashboard, không external issue/PR, không subagent/model switch. Scout/Judge/Worker là vai trò do PM hiện tại thực hiện tuần tự; không phải ủy quyền agent.

## Source precedence và baseline đã đọc

1. `docs/qa/day122/DAY122_ENTRY_CONTRACT.md`.
2. `docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md`, mục Day122–124: TEST / TEST / FIX-RETEST.
3. `docs/management/gates/D122-ONBOARDING-20261020-R3.json`.
4. `output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3/acceptance-manifest-visual.json`, observations, validation và publication validation.
5. Báo cáo r2/r3 và checkpoint đúng task/thread `knowledge_13-55_20-10-2026.md`.

Trạng thái trong artifact r3, không phải kết quả chạy device mới của phiên lập plan:

| Hạng mục | Có sẵn | Còn thiếu |
|---|---|---|
| Runtime | 113/113; 112 từ r2 + 1 Onboarding r3 | Không cần tái chạy chỉ để tăng số; phải kiểm tra coverage diagnostics trước khi reuse |
| Standard visual | 16 PASS / 1 FAIL / 88 pending trên105 rows | Review88 dòng; triage dòng FAIL |
| Stress visual | 8/8 runtime, 0/8 complete visual | Tám vùng coverage cần bổ sung |
| TalkBack | 0/7 accepted | Entry, focus/action/outcome/video cho7 journeys |
| Permission | Fixture states, chưa native sequence đủ | Permission Controller grant/deny/recovery |
| Diagnostics | Log r3 phủ ca mới; r2 có giới hạn ring buffer | Lập coverage map và chạy lại đúng ca thiếu log liên tục |
| Integrity/cleanup r3 | PASS,72 publication pins | Kiểm tra lại trước reuse; cleanup mới sau lượt mới |

R3 ghi source852/fingerprint `4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`; production Day121 APK SHA `90f6150bd3846a8c44df8d0e913f16af7e60cfa18723039b39d91a702493e5bc`; QA Onboarding r3 SHA `bc8694ab01638d055ad4f7c398319bbee494da88e02231b8056f1cdaa98828a1`. W0 phải xác minh lại, không lấy nhãn/hash trong plan thay kết quả thực tế.

## Non-Negotiable Constraints

- Không đổi production Flutter/UI, router, navigation, backend, API, flags, SRS, lockfile hoặc asset/golden gốc. Giữ nguồn nav và Rescue shield chuẩn.
- Không mở/sửa Supabase hoặc tạo user/cloud fixture. Không iOS, không Day123/124 implementation trong lane này.
- Không ghi thêm vào r1/r2/r3 đã seal; lưu successor mới `output-evidence/ui-v033-v034-runtime/day-122/closure-<run-id>/`.
- QA launcher chỉ nối production widgets/services cần test với fixture và entry đã khai báo; không fake Android permission, IME, Back hoặc TalkBack.
- Một task active; một device owner. Serial5556 trống mới dùng, AVD API35 read-only/software/no snapshot; không dừng ADB hoặc emulator khác.
- Không nâng toolchain/cài driver/framework mới. Collector/driver hiện có phải được xác định đúng hash và kiểm chứng trên actual journey.
- Zero model/API/imagegen calls, không delegation hoặc model switch. Không khôi phục budget r2 đã đóng.
- First failure bất biến; mỗi failure class harness/environment tối đa một correction có evidence. Lỗi lặp dừng nhánh đó, tiếp tục task khác độc lập nếu an toàn.

## Giải quyết vòng chờ Day122 ↔ Day124

`D122-VIS-001` Back/status-bar overlap là lỗi thật nhưng severity hiện chỉ P2_PROVISIONAL. W0/W3 phải chốt bằng reproduction, tap/accessibility/alternative-back và ảnh native, không tự hạ severity để mở gate.

- Nếu đúng P2, không chặn critical action, đã review113/113 và không vi phạm điều kiện an toàn khác: giữ visual FAIL/open defect với owner, reproduction và Day124 retest. Gate TEST có thể PASS theo contract “no P0/P1”; tuyệt đối không đổi dòng đó thành visual PASS hoặc claim UI hết lỗi.
- Nếu Back không dùng được, focus/action critical không reachable, hoặc được chốt P0/P1: Day122 giữ BLOCKED. Lập đề xuất Day122-deviation với allowed files, red/green, rollback và affected retest trước mọi product fix; plan TEST này không tự cấp quyền sửa production.
- Không yêu cầu113 visual PASS nếu contract chỉ yêu cầu113 executed/reviewed và no P0/P1. Ngược lại không miễn điều kiện7/7 critical TalkBack hoặc native permission vì có fixture xanh.

## Current Tranche — thứ tự thực thi

### W0 / T001 — Khóa danh sách còn thiếu và điều kiện đóng

Thời lượng dự kiến20–30 phút.

1. Xác minh current source inventory, APK, r1/r2/r3 pins, gate và ledger; nếu source drift thì dừng reuse và xác định đúng build, không overwrite baseline.
2. Tạo campaign successor với120 ID gốc:113 responsive +7 TalkBack; permission/system cases là supplemental IDs riêng, không cộng vào113/7.
3. Tạo per-row coverage map: source/build, viewport/font, precondition, checkpoint stages, visual judgment, native service/input, diagnostic start/end, cleanup owner.
4. Phân biệt reused runtime, reused visual và fresh proof. Chỉ reuse một lớp khi đủ oracle lớp đó.
5. Tạo named missing-case queue và diagnostics rerun list, không tạo placeholder receipt rồi tính PASS.

Đầu ra: campaign contract, baseline/source pins, coverage map, exact pending queue và triage rule. PASS khi khớp16+1+88+8=113 và7 unique TalkBack, mỗi khoảng trống có action/owner/oracle. Chưa boot emulator.

### W1 / T002 — Review88 standard rows từ ảnh hiện có

Thời lượng dự kiến90–150 phút; chia4 batch22 rows để có tiến độ thực, không coi batch là full campaign completion.

- Xem từng cặp ảnh original resolution đã pin; đối chiếu row/screen/viewport và expected content.
- Kiểm tra text wrap, truncation quan trọng, ảnh/pet crop, căn giữa, thiếu/thừa control theo UI source, safe area, fixed CTA/nav, scroll và decoration.
- Mỗi dòng có judgment, reviewer, timestamp, ảnh/hash và finding/next capture nếu thiếu. Ảnh không đủ→CAPTURE_REQUIRED, không tự suy FAIL/PASS.
- Chỉ được tái sử dụng16 visual PASS cũ sau xác minh pins/source. Không dùng contact sheet/OCR/ảnh không đen để thay review raw.

Đầu ra: review88 rows + danh sách capture có target cụ thể. PASS của task này là88/88 đã phân loại có evidence, không phải bắt buộc88 product PASS. Defect mới được ghi severity, không sửa production.

### W2 / T003 — Chuẩn bị harness chung trước device

Thời lượng dự kiến45–75 phút. Chỉ thêm QA files, không sửa harness đã seal.

1. Reuse host checkpoint/ACK r3; mỗi stage có run/case/screen/viewport identity. Locator target phải unique trong đúng window/package.
2. Capture trên scroll container theo key/semantics, không chọn first Scrollable. Dùng bounds/visible/hit-test và end-offset thực để quyết định; không dùng sleep rồi PASS.
3. Chuẩn bị7 entry flows dùng production widget tree; ghi rõ fixture Auth/backend/map, runtime flags và action nào thực sự được chứng minh. Không giả production flag false là enabled.
4. Reuse collector không suppress TalkBack, video collector liên tục, device timestamps; không uiautomator dump kiểu làm ngắt service. Kiểm tra input endpoint/driver thực, không assume8554 đã tồn tại.
5. Thêm validator riêng: identity/provenance, per-row coverage, TalkBack action, diagnostics, cleanup. Kiểm thử positive fixture hợp lệ + negatives sai case/APK, ảnh cũ, mất focus/outcome/video, logcat thiếu interval, collector nonzero.
6. Counterfactual cho bug harness mới: tái lập hành vi sai có kiểm soát phải RED, bản sửa GREEN. Chạy analyze/test đúng QA files trước device; không rebuild APK nếu build inputs không đổi. Nếu QA launcher đổi phải build/pin APK mới, rerun các ca phụ thuộc launcher đó.

Đầu ra: deterministic checks và runnable recipes. Local không đạt sau correction thì không chạy native branch để tích lũy proof không hợp lệ.

### W3 / T004 — Native capture tám stress + các standard thiếu vùng

Thời lượng dự kiến45–75 phút cộng phát sinh theo queue W1. Boot chỉ sau local gate.

Preflight: snapshot/ownership/settings/permissions/network/display; cold-launch production APK/hash; kiểm tra TalkBack package/version/input endpoint trong cùng boot; continuous logcat trước case đầu. Device canary trên đúng picker/entry dự định chạy, không mở lại generic Day103 canary.

| Stress | Checkpoint/action phải bổ sung |
|---|---|
| Onboarding | Ba ô nhập ở giữa form; wrap/validation và CTA trên IME thật |
| Pet Edit | Các ô giữa form, validation, camera/avatar và CTA sau nhập với IME |
| Vet Map | Scroll đúng permission panel tới cuối; tất cả CTA reachable/hit-testable, không che nav |
| Notifications | Toàn quiet-hours card, full accessible heading, empty/recovery CTA |
| Rescue expanded | Danh sách giữa/cuối, Thu gọn thực sự hoạt động; nav vẫn ở đáy |
| Rescue selected | Trọn selected card, close và Xem chi tiết; action mở đúng detail hoặc đóng card |
| Shelter Chat | Message/status giữa trang, quick replies cuối hàng, nhập→send→outcome qua fixture controller, composer trên IME |
| My Requests | Nội dung/status/CTA ở các vị trí giữa và cuối dynamic list12 item |

Text2.0,320×568 theo stress contract; Chat360×800. Không random capture mọi row: dispatch exact missing stage, receipt chỉ cộng sau oracle. Kết hợp evidence cũ hợp lệ và capture mới có provenance rõ; không giả các ảnh khác run là một continuous video.

### W4 / T005 — Native permission và recovery

Thời lượng dự kiến25–40 phút. Mỗi case có declared clean precondition; chỉ tác động package/fixture do run sở hữu.

| ID | Proof bắt buộc |
|---|---|
| D122-PERM-01 | Chưa grant→Android Permission Controller đúng package→While using→production location service/picker tiếp tục và có kết quả |
| D122-PERM-02 | Clean deny→error/state/accessible message; manual fields từ trống và CTA recovery hoạt động |
| D122-PERM-03 | Repeated deny/denied-forever theo API35→không loop dialog; manual/settings fallback đúng |
| D122-PERM-04 | Settings cấp lại quyền rồi relaunch không reinstall/clear→location action phục hồi |
| D122-PERM-05 | Location service OFF→thông báo đúng và manual còn dùng được; bật ON→recovery |

Permission dialog phải là system window, không mock. Production service/picker có thể test bằng QA entry, nhưng không claim Rescue Create production đã bật. Giữ privacy/Confirm-no-draft semantics; GPS fixture công khai nếu cần, không mở lại full Day103 matrix. Native Back/IME/insets dùng evidence đã kiểm tra coverage, bổ sung trên flow thay đổi nếu thiếu.

### W5 / T006 — Bảy TalkBack journeys thực

Thời lượng dự kiến90–150 phút. Mỗi journey có identity, service/touch-exploration bound trước/sau, video bao phủ, focus events, labels/state và ít nhất critical actions/outcomes tương ứng. Stress/IME2.0 dùng ở điểm rủi ro, không ép mọi viewport thành cùng font hoặc tạo denominator mới.

| ID | Đường đi/action phải được chứng minh |
|---|---|
| TB-AUTH | Onboarding/auth heading→fields→validation→CTA; control quan trọng reachable, label/state không mất |
| TB-HOME-PET | Pet carousel→Pet Detail→Back trả focus hợp lý; đúng selected pet |
| TB-VET | GPS/permission hoặc manual fallback→clinic detail→review sheet→đóng/quay lại; focus không lọt sau modal |
| TB-HEALTH | Timeline→reminder editor→field/validation→save hoặc cancel, nhận outcome đúng |
| TB-NOTIFICATIONS | Duyệt danh sách/empty/error state→item/retry/settings action, full accessible names |
| TB-RESCUE | Expand→collapse; chọn marker→selected card→Xem chi tiết→Back, nav shield/label và focus ổn định |
| TB-ADOPTION-CHAT | Adoption Detail→My Requests→Shelter Chat; nhập IME→gửi/quick reply→outcome và Back |

- Swipe/double-tap qua đường input đã chứng minh trên actual flow; exit0 driver hoặc ACTION_CLICK riêng không chứng minh TalkBack activation.
- Mỗi action ghép focus trước thao tác, event trong khoảng device time, target đúng và kết quả sau. Accessible name EditText có thể từ hint, không coi content-desc trống là lỗi tự động.
- Không clone một journey thành7 PASS. Fixture send/save chỉ chứng minh client interaction, không live backend.
- Nếu endpoint/automated input không hoạt động sau một correction: đánh dấu chính branch đó BLOCKED và thu bằng chứng; không lặp framework/driver vô hạn. Hybrid chỉ khi có input path và phiên người dùng sẵn sàng, không tự đổi chuẩn sang semantics test.
- Không claim phát âm tiếng Việt nếu chưa có audio capture/review.

### W6 / T007 — Bù diagnostics, regression và provenance cuối

Thời lượng dự kiến30–90 phút; có thể tăng nếu W0 phát hiện nhiều ca cũ thiếu interval log.

- Với mỗi row/journey, map start/end device time + process/UID/entrypoint→logcat bao phủ. Ring buffer cuối lượt không tự đủ chứng minh zero fatal toàn lane.
- Reuse113 runtime chỉ khi oracle tương ứng còn hợp lệ. Rerun subset thiếu diagnostics/build/identity; nếu coverage map cho thấy toàn batch cũ thiếu, phải rerun batch cần thiết với continuous capture. Không hứa “tuyệt đối không rerun” rồi miễn điều kiện log.
- Scan fatal/ANR/Flutter/platform-channel; không bỏ qua fatal collector vì khác package app. Phân loại expected environment warnings bằng evidence, không ignore regex rộng để lấy xanh.
- QA-only change→QA tests/analyze/focused device cases. Full app regression/coverage/dependency audit chỉ chạy mới khi dependency/product/build-input risk thực sự đổi; inherited Day121 phải ghi rõ.
- Pin từng QA APK dùng cho từng ca; production APK cuối cold-launch smoke/hash riêng. Source852 và historical pins phải khớp trước đóng.

### W7 / T999 — Cleanup, nghiệm thu và bàn giao

Thời lượng dự kiến30–45 phút, không bắt đầu case mới khi đã bước vào cleanup.

1. Restore/readback settings, permissions và permission flags, font/display, network, enabled accessibility services/touch exploration theo snapshot. Setting ban đầu null thì delete, không ghi string null.
2. Dừng đúng PID+start-time UTC ticks+executable+command+serial thuộc run. Không kill shared ADB. Kiểm tra serial/ports/process/AVD config.
3. Dừng collector/video/log writers, xác minh file ổn định rồi hash/byte count. Scan secret/PII có scope, không upload raw chưa review.
4. Hai validator độc lập về chức năng: acceptance và provenance/cleanup. Cả hai phải PASS; không dùng checksum xanh che missing case.
5. Full acceptance:113/113 executed +113/113 visual classified/reviewed,7/7 native TalkBack PASS, supplemental system cases đủ, no fatal/ANR trong required intervals, visual P0/P1=0. P2 đúng contract phải được ghi open/owned, không biến thành PASS.
6. Tạo successor report, manifest, coverage/diagnostics map, defect ledger, gate addendum, publication seal, ledger closure và checkpoint thống nhất. Không overwrite gate lịch sử.
7. Chỉ khi Day122 gate PASS mới chuyển Day123 READY_NOT_STARTED và đọc entry/toolchain requirements. Plan này không giả macOS/VoiceOver đã có sẵn hoặc đã PASS.

## Thời gian, thứ tự ưu tiên và điểm dừng

Ước lượng **6–10 giờ thực làm**, không cam kết một phiên ngắn có thể PASS. Phần biến động lớn nhất là completeness của diagnostics cũ và input/entry cho7 journeys. W0/W2 cho phép sửa estimate bằng số ca thực, không gia hạn lén một hard budget cũ.

Critical path: W0→W1→W2→W3→W4→W5→W6→W7. Có thể làm hết review local khi native branch blocked; không kết thúc goal chỉ vì một slice vướng, nhưng không fabricate gate PASS. Không chạy nhiều emulator/agent song song.

Stop branch khi source/hash drift, cleanup không bảo đảm, cùng harness failure lặp sau một correction, product P0/P1 cần authority mới, hoặc external/credential/destructive scope mới. Ghi exact blocker, tiếp tục work item độc lập còn an toàn. Không đặt thêm cửa confirm cho ordinary in-scope steps.

## Deliverables và Definition of Done

- Campaign120 canonical IDs + supplemental permission IDs riêng, stage/action journal và coverage map.
- 113 visual dispositions có raw evidence; không còn REVIEW_REQUIRED/CAPTURE_REQUIRED/NOT_RUN không được giải thích thành terminal outcome hợp lệ theo contract.
- 7 journey receipts riêng với focus/action/video/service/outcome; không TEST_DEMO thay TalkBack.
- Diagnostics liên kết từng required interval, zero unresolved critical error.
- Defect ledger giữ D122-VIS-001 và finding mới, severity có proof; không xóa FAIL lịch sử.
- Acceptance PASS, provenance/cleanup PASS; source và historical gates nguyên vẹn.
- Report nói rõ Day122 TEST PASS có/không open P2, không gọi là app zero-defect hoặc release approval.

## Canonical Board

`docs/goals/day122-android-closure/state.yaml` là task truth; goal.md là charter/plan. Một task active. Các task bên dưới chưa được thực thi bởi việc viết plan.

## Run Command

```text
/goal Follow docs/goals/day122-android-closure/goal.md.
```

## PM Loop và Stop Rule

Sau khi user yêu cầu thực thi: đọc state, xác minh active task/authority/live inputs, thực hiện allowed files, ghi receipt, rồi chọn task an toàn tiếp theo. Không tự delegate. Không hoàn thành goal vì đã viết plan, local harness xanh hoặc một slice xong. Chỉ final PM audit với full_outcome_complete:true và mapping tất cả required proofs mới đóng goal; failure có căn cứ phải giữ BLOCKED/PARTIAL trung thực.
