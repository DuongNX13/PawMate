# Hợp đồng cập nhật SRS PawMate Phase 1 và Phase 2

Ngày chốt nguồn: 22-07-2026

Trạng thái: `XLSX_V1.1_EXPORTED / QA_INDEPENDENT_PASS / PRODUCT_ADOPTION_PENDING`

Phương pháp biên tập: `analyze -> review -> revise` theo Vietnamese Document Engine

## 1. Mục tiêu

Tài liệu này khóa nội dung cần đưa vào bản phát hành kế tiếp của hai workbook SRS:

- `PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx`;
- `PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx`.

Phạm vi gồm toàn bộ 21 sheet trong mỗi workbook, thiết kế Chocomint mới nhất có thể kiểm chứng, thay đổi backend Rescue đã hoàn tất đến Day 36 và trạng thái thực tế của Day 37/38. Không được dùng tài liệu này để suy diễn rằng Day 37, Day 38 hoặc G5A đã hoàn tất.

## 2. Khóa đầu vào và nguyên tắc phát hành

| Đầu vào | SHA-256 | Quy tắc |
|---|---|---|
| Phase 1 v1.0 | `51F155D33E557999FB623B359E4F8247CE1B4393BDA1B3BB6CBC58D715258555` | Giữ nguyên, không ghi đè |
| Phase 2 v1.0 | `851C1B14F2899DBC8D0D9D33527F0B806F8EA29B9898344773B9031303DEEF3B` | Giữ nguyên, không ghi đè |

Bản xuất v1.1 đã tạo:

- `PawMate_SRS_Phase1_22-07-2026_v1.1.xlsx`;
- `PawMate_SRS_Phase2_22-07-2026_v1.1.xlsx`.

Không sửa lịch sử Figma v0.27/v0.28/v0.29/v0.30. Không thay đổi backend thuộc lane Day 37/38 trong đợt cập nhật tài liệu.

## 3. Quyết định về nguồn thiết kế

Thứ tự nguồn sự thật:

1. Flutter hiện tại là nguồn sự thật cho hành vi runtime.
2. Figma v0.29 section `442:2` và responsive v0.30 section `444:3050` là đầu vào đã khóa.
3. Figma v0.31 section `453:7374` là artifact thiết kế mới nhất của change-control, có đủ 56/56 clone theo tên và kích thước nhưng toàn bộ wave chưa được phê duyệt.
4. P1-01 frame `453:7378` là ngoại lệ đã có delta được duyệt: bỏ ba progress rail ở ảnh hero.
5. Figma v0.32 section `453:10333` mới có 15/77 responsive proof, không được ghi là nguồn hoàn chỉnh.
6. Stitch chỉ là nguồn tham khảo; không thay thế Figma hoặc runtime.

Bộ ảnh chuẩn bị cho workbook nằm tại:

`output-evidence/srs-update-20260722/figma-v031/`

Đã xác minh: 56 PNG, 56 hash khác nhau, 56/56 có kích thước `390x844`, tổng 6.041.591 byte. Khi nhúng ảnh v0.31 vào SRS phải gắn nhãn `Thiết kế mục tiêu v0.31 - chưa hoàn tất gate toàn cục`; riêng P1-01 được ghi `delta no-rails đã được xác minh`.

## 4. Đánh giá mức độ thay đổi

### 4.1 Phase 1

Thay đổi **đáng kể ở lớp UI/UX**, nhưng không làm đổi phạm vi nghiệp vụ cốt lõi của 16 màn:

- chuyển sang Chocomint và token trạng thái có ngữ nghĩa;
- chuẩn hóa Be Vietnam Pro và type scale;
- CTA compact có điều kiện, vùng chạm tối thiểu 48x48;
- bottom navigation năm tab, safe-area thật và Rescue shield;
- responsive 360/390/412/430, text scale 1.0/1.3/2.0, IME và overflow;
- P1-01 bỏ ba progress rail;
- Phase 1 hiện là 16/16 màn runtime, nhưng W8/W9 của change-control v0.31 vẫn fail-closed vì thiếu bằng chứng iOS, accessibility journey, responsive Figma và traceability.

### 4.2 Phase 2

Thay đổi **rất đáng kể ở hợp đồng dữ liệu/API**, nhưng chưa đủ điều kiện nâng trạng thái màn hình mobile:

- Day 34-36 đã tạo persistence, read API, write/media/comment/status API và proof local/cloud tương ứng;
- P2-01 vẫn là staged surface với flag browse mặc định tắt;
- P2-02..P2-16 vẫn là `DESIGN_ONLY_PHASE2`;
- Day 37 đang `IN PROGRESS`;
- Day 38 đang `NOT STARTED`;
- G5A chưa PASS, vì vậy không được ghi P2-01..P2-08 là runtime-complete hoặc E2E-complete.

## 5. Quy tắc design system phải đồng bộ vào cả hai workbook

### 5.1 Màu

| Vai trò | Giá trị |
|---|---|
| Deep Green / Primary | `#2D6A4F` |
| Brown / Brand text | `#5C3C25` |
| Mint | `#95D5B2` |
| Light Beige | `#E9F5DB` |
| White | `#FFFFFF` |
| Success / container | `#2D6A4F` / `#D8F3DC` |
| Warning / container | `#8A5A16` / `#F7E7BF` |
| Error / container | `#8A3D2F` / `#F4D8CF` |
| Info / container | `#315B72` / `#DCEAF1` |
| Offline | `#5F6368` |
| Disabled content / container | `#7B746F` / `#E6E1DD` |
| Outline / divider / focus ring | `#B9AAA1` / `#DED4CE` / `#2D6A4F` |

Cấm White-on-Mint. Nội dung bình thường đạt tối thiểu 4,5:1; text lớn và control đạt tối thiểu 3:1. Trạng thái không chỉ biểu đạt bằng màu.

### 5.2 Typography

- Be Vietnam Pro 400/500/600/700; Material Icons chỉ dùng cho icon.
- Page title 28/36; có thể xuống 24/32 ở màn hẹp hoặc text scale lớn.
- App bar 22/28; section 20/28; card/row 16/24.
- Body/field 16/24; button 14/20; metadata 13/18 hoặc tối thiểu 12/16.
- CTA chính không truncate; mô tả và chat phải wrap, không tràn container.

### 5.3 CTA, navigation và layout

- Primary CTA: tối thiểu 48 px cả phần nhìn thấy và vùng chạm.
- Compact CTA 36 px chỉ áp dụng cho nhãn một dòng ở text scale không quá 1.3; vùng chạm vẫn 48x48.
- Khi nhãn không vừa hoặc text scale lớn hơn 1.3, chuyển full-width/vertical và auto-height; không có hard cap 52 px cho accessibility.
- Bottom navigation giữ đúng `Home / Vet / Health / Rescue / Profile`, content height 68 px cộng bottom inset thật, icon 24 px, label 13/18, target 48x48.
- Rescue dùng shield/pet-rescue outline đã duyệt, không dùng paw glyph.
- SafeArea/MediaQuery và constraint-driven layout; không hardcode canvas 390.
- Proof widths: 360, 390, 412, 430; text scale: 1.0, 1.3, 2.0.
- Fixed CTA/nav không che content; map chỉ edge-to-edge ở canvas, control vẫn nằm trong safe area; IME không che field hoặc submit action.

## 6. Ma trận cập nhật workbook Phase 1

| Sheet | Cập nhật bắt buộc |
|---|---|
| Mục lục | Đổi `C3` sang Phase 1 SRS v1.1; ghi nguồn v0.29/v0.30 + v0.31 change-control; thêm trạng thái runtime 16/16; sửa hai hyperlink `AQ7/AQ8` đang trỏ `null!A1`; cập nhật ghi chú `C25`. |
| 01_Onboarding | Thay ảnh chính bằng `P1-01_Onboarding.png`; cập nhật `AD2`, `AI2`, `C6`, `B18:B19`; ghi rõ bỏ ba progress rail; sửa `Tiếp tục -> /auth/register` và `Bỏ qua và đăng nhập -> /auth/login`, không đi P2-03; đồng bộ 48x48, text scale và safe area. |
| 02_Login | Dùng `P1-02_Login_Screen.png`; cập nhật provenance/design system; giữ auth contract và thêm keyboard/offline/error/long-copy requirements. |
| 03_Register | Dùng `P1-03_Register.png`; cập nhật provenance/design system; thêm validation, IME, text-scale và accessible error association. |
| 04_OTP_Verification | Dùng `P1-04_OTP_Verification.png`; cập nhật cooldown/expiry/resend states, text scale và 48x48. |
| 05_Pet_List | Dùng `P1-05_Pet_List.png`; cập nhật bottom-nav contract, selected pet/loading/empty/offline states và safe inset. |
| 06_Pet_Form | Dùng `P1-06_Pet_Form.png`; cập nhật auto-growing field, media recovery, keyboard reachability và CTA auto-height. |
| 07_Home_Screen | Dùng `P1-07_Home_Screen.png`; cập nhật hierarchy, bottom nav, responsive cards/rows và overflow; không biến Home thành dashboard mới. |
| 08_Vet_Map | Dùng `P1-08_Vet_Finder_Map.png`; cập nhật map-edge-to-edge-with-safe-controls, permission states và list fallback. |
| 09_Vet_List | Dùng `P1-09_Vet_List.png`; cập nhật bottom nav, empty/error/offline và long-content layout. |
| 10_Vet_Detail | Dùng `P1-10_Vet_Detail.png`; cập nhật adaptive top bar, CTA 48x48, review/navigation states. |
| 11_Write_Review | Dùng `P1-11_Write_Review.png`; cập nhật adaptive modal/sheet, keyboard, validation, submit/error states. |
| 12_Health_Timeline | Dùng `P1-12_Health_Timeline.png`; cập nhật row/divider density, status tokens, bottom nav và long timeline. |
| 13_Add_Health_Event | Dùng `P1-13_Add_Health_Event.png`; cập nhật field/CTA/picker behavior, unsaved changes và IME. |
| 14_Reminder_Calendar | Dùng `P1-14_Reminder_Calendar.png`; cập nhật adaptive date/time picker, due/overdue/done states và safe area. |
| 15_Notification_Center | Dùng `P1-15_Notification_Center.png`; cập nhật read/unread, empty/offline/deep-link/long-text; Rescue deep link vẫn staged. |
| 16_Profile | Dùng `P1-16_Profile_Screen.png`; cập nhật bottom nav, long name, unavailable future rows và responsive behavior. |
| State_Coverage | Đổi `A1` sang v0.31 change-control; thay 24 ảnh bằng `ST-01..ST-24`; đổi mọi `>=44px` thành `>=48x48`; bổ sung SafeArea, text scale 1.0/1.3/2.0, reduced motion, IME và overflow. |
| Flow_Map | Đổi tiêu đề/source v0.19 sang SRS v1.1; bảo toàn luồng Phase 1; thể hiện `/rescue` là staged/fail-closed và không có API call khi browse tắt. |
| Coverage_Matrix | Bổ sung design status, runtime status, responsive proof và evidence status; 16 màn là runtime, nhưng v0.31 global gate chưa PASS. |
| Impact_Matrix | Đổi tiêu đề/source v0.27 sang v1.1; đồng bộ 48x48/safe-area/navigation; giữ Notification -> Rescue ở trạng thái pending/staged, không ghi live Rescue complete. |

## 7. Ma trận cập nhật workbook Phase 2

| Sheet | Cập nhật bắt buộc |
|---|---|
| Mục lục | Đổi `C3` sang Phase 2 SRS v1.1; ghi design-only/staged status; sửa `AQ7/AQ8`; thêm Day 34-38 status và G5A fail-closed; cập nhật `C25`. |
| 01_Rescue_Home | Dùng `P2-01_Rescue_Home.png`; trạng thái `STAGED_PHASE2_FLAG_OFF`; browse flag mặc định false; disabled route không gọi API; khi bật dùng public GET list/detail với optional bearer và no-store; không hiển thị tổng số giả. |
| 02_Create_Lost_Alert | Dùng `P2-02_Create_Lost_Alert.png`; `DESIGN_ONLY`; create phụ thuộc browse; draft/auth/idempotency/version/media requirements; không claim mobile implemented. |
| 03_Lost_Info_Form | Dùng `P2-03_Lost_Info_Form.png`; `DESIGN_ONLY`; field limits, exact private location, draft preservation, validation và IME. |
| 04_Case_Detail | Dùng `P2-04_Case_Detail.png`; `DESIGN_ONLY`; public allowlist, viewer permissions mặc định false, deleted-case eviction và no-store. |
| 05_Rescue_Map | Dùng `P2-05_Rescue_Map.png`; `DESIGN_ONLY`; chỉ khu vực ước tính/uncertainty area; cấm pin chính xác, địa chỉ, chỉ đường hoặc đọc tọa độ trong semantics. |
| 06_Case_Comment | Dùng `P2-06_Case_Comment.png`; `DESIGN_ONLY`; authenticated/create flag, closed-discussion conflict, IME và giữ nội dung chưa gửi trong memory. |
| 07_Case_Status_Update | Dùng `P2-07_Case_Status_Update.png`; `DESIGN_ONLY`; chỉ owner; duy nhất `missing -> found`; expected status/version, confirmedSafe; không có reopen. |
| 08_Case_Discussion | Dùng `P2-08_Case_Discussion.png`; `DESIGN_ONLY`; authenticated/create flag, stale/closed state, composer safe-area/IME; không claim delivery notification. |
| 09_Adoption_Swipe_Deck | Dùng `P2-09_Adoption_Swipe_Deck.png`; `DESIGN_ONLY`; giữ swipe trái/bỏ qua, swipe phải/mở profile; Adoption không trở thành tab chính. |
| 10_Adoption_Profile | Dùng `P2-10_Adoption_Profile.png`; `DESIGN_ONLY`; CTA fixed nhưng không che content, hỗ trợ text scale. |
| 11_Adoption_Request_Form | Dùng `P2-11_Adoption_Request_Form.png`; `DESIGN_ONLY`; form validation, consent, IME và CTA auto-height. |
| 12_Shelter_Chat | Dùng `P2-12_Shelter_Chat.png`; `DESIGN_ONLY`; bubble/description wrap, composer safe-area/IME và offline/error states. |
| 13_Health_Hub | Dùng `P2-13_Health_Hub.png`; `DESIGN_ONLY`; không nhầm với Health tab Phase 1; áp dụng design system/state contract. |
| 14_Notification_Preferences | Dùng `P2-14_Notification_Preferences.png`; `DESIGN_ONLY`; controls adaptive, long labels và permission/error states. |
| 15_Privacy_Defaults | Dùng `P2-15_Privacy_Defaults.png`; `DESIGN_ONLY`; privacy-by-default, không lộ contact/location riêng tư. |
| 16_Profile_Controls | Dùng `P2-16_Profile_Controls.png`; `DESIGN_ONLY`; không bật feature chưa có handler; áp dụng bottom-nav/safe-area khi có shell. |
| State_Coverage | Đổi `A1` sang v0.31 change-control; thay 24 ảnh `ST-01..ST-24`; đổi `>=44px` thành `>=48x48`; bổ sung stale/deleted/owner/viewer/permission/IME/text-scale states. |
| Flow_Map | Đổi nguồn v0.19 sang v1.1; route canonical `/rescue`, `/rescue/create`, `/rescue/create/details`, `/rescue/map`, `/rescue/:caseId`, comment/status/discussion; tất cả fail-closed theo flag/permission. |
| Coverage_Matrix | Tách bốn cột trạng thái: backend API, backend evidence, Day 37/38 gate, mobile/UI. P2-01 staged; P2-02..16 design-only. |
| Impact_Matrix | Đổi nguồn v0.27 sang v1.1; map các row Rescue sang contract canonical Day 35/36; không blanket đổi sang IMPLEMENTED; giữ owner/viewer/privacy/error/fallback và G5A blockers. |

## 8. Hợp đồng backend Rescue được phép ghi vào Phase 2 SRS

### 8.1 Đã triển khai và có bằng chứng trước Day 37

- 10 endpoint: hai read endpoint Day 35 và tám mutation/media endpoint Day 36.
- Prisma models cho draft, public case, exact private location, media, idempotency, outbox, comment và status history.
- Idempotency/concurrency trong transaction có advisory lock.
- Publish tách location riêng tư/công khai và tạo status event + outbox atomically.
- Status owner-only `missing -> found`, optimistic version; backend enforce permission.
- Full backend baseline ngày 21-07-2026: 28 suites/212 tests; real local Rescue DB 3 suites/8 tests.
- Supabase foundation, bốn read index và hai media bucket 50 MiB có proof ngày 21-07-2026.
- Source Day 36 hiện tại khớp 9/9 hash trong machine proof.

### 8.2 Read contract Day 35

- `GET /rescue/cases` và `GET /rescue/cases/:caseId` là public, bearer tùy chọn, `Cache-Control: no-store`.
- Filter: status, species, time range, paired lat/lng, radius 100..20000, recent/distance, limit 1..50 và opaque cursor.
- Cursor gắn với filter fingerprint; thay filter/location phải bỏ cursor và generation cũ.
- Public DTO dùng allowlist; cấm owner ID, exact/private location, phone/contact preference, storage/hash internals và raw metadata.
- Chỉ giữ sanitized page trong process memory khi refresh lỗi; đánh dấu stale ngay và purge khi route/session/process kết thúc.

### 8.3 Write/media contract Day 36

- Draft create/update và publish yêu cầu auth, owner, idempotency/expectedVersion theo endpoint.
- Tối đa năm media đã verify/attach; JPEG/PNG/WebP tối đa 10 MiB, MP4 tối đa 50 MiB.
- Public derivative phải sanitized; metadata vị trí bị loại trước khi lộ URL công khai.
- Error contract phải map an toàn: auth, permission, not found/deleted, validation, status/version conflict, idempotency conflict, media và network/system.

## 9. Trạng thái Day 37/38 và các blocker phải giữ nguyên

| Hạng mục | Trạng thái ngày 22-07-2026 | Cách ghi trong SRS |
|---|---|---|
| Day 37 - Rescue Backend Feature Test | `COMPLETE_WITH_DEFECTS` | Clean-chain machine proof đã PASS migration/rollback/idempotency/focused/full tests/static gates; còn defect dependency audit `fast-uri` ở thời điểm Day 37. Xem `docs/engineering/day37_rescue_backend_feature_test_status.md` và `output-evidence/day37/final-20260722-1510/`. |
| Day 38 - Fix, Verify, Integration | `IN PROGRESS` | Privacy quantization, contract clarification và dependency remediation đã thực hiện; cần canonical full-suite/evidence sign-off trước khi nâng trạng thái. Không claim cloud, mobile hay notification delivery. |
| G5A | `NOT PASSED` | Chặn live Day 39 wiring và mọi claim Rescue mobile complete |

Blocker/gap cần đưa vào risk/open decision:

1. Current clean-migration chain: đã có bằng chứng độc lập trên disposable local PostgreSQL ở Day 37; không suy diễn thành Supabase cloud proof.
2. Auth contract lệch: một số SRS/traceability cũ coi P2-01 authenticated, trong khi backend list/detail là public với optional bearer; Product/BA phải chốt trước G5A.
3. Outbox chỉ có producer; Day 38 khóa rõ `producer-only`, consumer/delivery/retry/acknowledgement vẫn deferred. Không claim notification delivery.
4. Day 37 đã ghi coverage đo được (line 85.34%, statements 85.25%, functions 89.53%, branches 69.65%); đây là evidence, không tự động coi là G5A threshold PASS khi roadmap chưa phê duyệt ngưỡng.
5. Privacy radius/contact drift đã được xử lý ở contract: public coordinate là tâm cell định lượng cố định 0.003° với uncertainty bound 500 m; `contactChannel` không nằm trong live list/detail DTO và được ghi deferred. G5A vẫn cần approver xác nhận.
6. Day 37 dependency defect `fast-uri` đã được remediate trong Day 38 bằng lockfile/package override 3.1.4; chỉ đóng sau khi canonical `npm audit` và full test evidence cùng manifest được lưu.

Nhãn quyết định: các mục 1, 2 và 5 là `CẦN XÁC MINH / CẦN PHÊ DUYỆT TRƯỚC G5A`; không được chuyển thành requirement đã khóa hoặc trạng thái PASS trong workbook v1.1.

## 10. Quy trình xuất workbook khi spreadsheet runtime được cấp

1. Nạp từng workbook v1.0 và xác minh SHA-256 đầu vào.
2. Lưu thành v1.1 ở thư mục mới; không ghi đè v1.0.
3. Chỉ thao tác vùng thực có nội dung; không rewrite dimension format `A1:BI1000`.
4. Cập nhật metadata và nội dung theo ma trận 21 sheet ở trên.
5. Thay ảnh qua drawing/media relationship, giữ anchor, kích thước, row height, column width và merged cells.
6. Sửa hyperlink hỏng `Mục lục!AQ7/AQ8`.
7. Thêm vùng trạng thái `Roadmap / Evidence` riêng; không tái sử dụng business-state của `07_Case_Status_Update`.
8. Kiểm tra không có `#REF!`, `#DIV/0!`, `#VALUE!`, `#NAME?`, hyperlink hỏng hoặc ảnh mất relationship.
9. Render tất cả 42 sheet để kiểm tra cắt chữ, ảnh, overflow, wrap, tiêu đề và trạng thái.
10. So hash hai file v1.0 để chứng minh nguồn không đổi; xuất SHA-256 cho hai file v1.1 và evidence manifest.

## 11. Điều kiện nghiệm thu

- 42/42 sheet có metadata v1.1 và nguồn thiết kế đúng.
- 32/32 screen sheet có ảnh design chính tương ứng.
- 2/2 State_Coverage có đủ 24 state và ảnh hợp lệ.
- Không còn tham chiếu v0.19/v0.27 như nguồn hiện hành; lịch sử vẫn được ghi rõ.
- Không còn quy tắc touch target 44 px; toàn bộ dùng tối thiểu 48x48.
- Phase 1 ghi đúng 16 runtime screens; P1-01 no-rails.
- Phase 2 ghi đúng P2-01 staged, P2-02..P2-16 design-only.
- Day 37/38/G5A không bị nâng trạng thái sai.
- Không lộ secret, PII, exact Rescue location hoặc private contact.
- Hai workbook nguồn v1.0 giữ nguyên hash.

## 12. Nguồn bằng chứng chính

- `docs/design/pawmate-v031-platform-ui/DESIGN.md`
- `docs/design/pawmate-v031-platform-ui/FIGMA_SOURCE_LOCK.json`
- `docs/design/pawmate-v031-platform-ui/FIGMA_CLONE_MANIFEST.md`
- `docs/design/pawmate-v031-platform-ui/FIGMA_CLONE_MAP.csv`
- `docs/design/pawmate-v031-platform-ui/SCREEN_INVENTORY.csv`
- `docs/design/pawmate-v031-platform-ui/contracts/RESCUE_FINAL_CONTRACT.md`
- `docs/design/pawmate-v031-platform-ui/contracts/FEATURE_AVAILABILITY.md`
- `docs/qa/ui-v031/W3_FIGMA_LIVE_AUDIT_2026-07-22.md`
- `docs/qa/ui-v031/W3_FIGMA_LIVE_AUDIT_2026-07-22_P1-01_NO_RAILS.md`
- `docs/qa/ui-v031/W8_CROSS_PLATFORM_QA_REPORT.md`
- `docs/qa/ui-v031/W9_HANDOFF_BLOCKED_REPORT.md`
- `docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md`
- `docs/management/pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md`
- `docs/engineering/phase2_route_data_contract.json`
- `docs/engineering/day34_rescue_persistence_status.md`
- `docs/engineering/day37_rescue_backend_feature_test_status.md`
- `docs/qa/rescue-backend/day38_api_contract_impact_report.md`
- `docs/product/srs_v031_day37_38_update_2026-07-22/day38_contract_addendum_2026-07-22.md`
- `docs/engineering/day35_rescue_read_api_status.md`
- `docs/engineering/day36_rescue_write_api_status.md`
- `docs/qa/phase2/day36_rescue_write_api_test_matrix.md`
- `output-evidence/day34/day34-cloud-schema-proof-20260721.json`
- `output-evidence/day35/day35-read-api-proof-20260721.json`
- `output-evidence/day36/day36-write-api-proof-20260721.json`

## 13. Trạng thái xuất bản đã xác minh

User đã cho phép dùng Excel/Office fallback. Hai workbook v1.1 đã được tạo bằng Microsoft Excel COM, kiểm tra sau build bằng OfficeCLI và QA độc lập ở chế độ read-only:

| Workbook | SHA-256 | Kết quả |
|---|---|---|
| `PawMate_SRS_Phase1_22-07-2026_v1.1.xlsx` | `0941F3BD4BDA4228AB137AC5A172919D5A7A1329C17D92FCBF09F8FDB8E78248` | `PASS` |
| `PawMate_SRS_Phase2_22-07-2026_v1.1.xlsx` | `8B53E336AB1B4042335C786648083D275A96D0E5DDB3101437D0A97AD0C418ED` | `PASS` |

Independent QA xác nhận 42/42 sheet, drawing/media relationship, hyperlink, marker v1.1, ảnh v0.31 và ba Excel render đại diện đều đạt; hai workbook v1.0 giữ nguyên hash. Evidence:

- [Build manifest](../../../output-evidence/srs-update-20260722/srs-v11-build-manifest.json);
- [Independent QA](../../../output-evidence/srs-update-20260722/qa-independent.md).

Correction này chỉ đóng blocker tạo/kiểm tra file `.xlsx`. Tại thời điểm xuất workbook, Product/BA adoption chưa được ghi nhận và Day 37/38 chưa có technical sign-off cuối; trạng thái mới hơn được ghi riêng ở checkpoint dưới đây để không viết lại lịch sử build.

## 14. Execution checkpoint sau khi xuất workbook

- Day 37: `PASS` sau khi defect dependency được Day 38 resolve và clean-chain current trả defect count 0.
- Day 38: `TECHNICAL PASS / IN PROGRESS FOR PRODUCT APPROVAL`.
- G5A: `PENDING_PRODUCT_BA_APPROVAL`, chưa PASS.
- Bốn decision cần duyệt: `G5A-DEC-AUTH-01`, `G5A-DEC-PRIVACY-01`, `G5A-DEC-CONTACT-01`, `G5A-DEC-OUTBOX-01`.
- Day 39: `NOT STARTED`; chưa đủ điều kiện `SRS APPROVED AND G5A PASS AND G4B PASS`.

Evidence mới: [Day 38 status](../../engineering/day38_rescue_backend_fix_verify_g5a_status.md), [G5A gate matrix](../../qa/rescue-backend/day38_g5a_gate_matrix.md), [decision record](../../architecture/day38_g5a_decision_record.md). Hai workbook v1.1 không được tái xuất để biến recommendation chưa duyệt thành requirement đã khóa; khi Product/BA quyết định, phải phát hành successor có change record và hash mới.

## 15. Product/BA adoption checkpoint — 2026-07-22 16:41 ICT

Product/BA đã `ADOPT_V1.1` cho hai workbook đã QA độc lập PASS. Hash workbook
không đổi; đây là adoption của artifact đã xuất, không phải tái xuất hoặc ghi đè
v1.0:

- Phase 1 v1.1: `0941F3BD4BDA4228AB137AC5A172919D5A7A1329C17D92FCBF09F8FDB8E78248`.
- Phase 2 v1.1: `8B53E336AB1B4042335C786648083D275A96D0E5DDB3101437D0A97AD0C418ED`.
- Approval evidence: [Product Owner approval record](../../management/pawmate_product_owner_approval_2026-07-22.md).

Day 37 remains `PASS`; Day 38/G5A is `PASS`; G4B and Day 39 remain closed until
the UI convergence gates pass. VoiceOver real-device journeys are tracked in
G4C, not counted as a G4B denominator requirement.

## 16. Machine-verifiable adoption and gate reconciliation

Checkpoint append-only này xác nhận các quyết định Product/BA sau khi workbook
đã được xuất và QA. Không workbook nào được ghi lại; hai hash adopted tại mục
15 vẫn là source of truth.

| Contract | Quyết định hiện hành |
|---|---|
| G5A | `APPROVE_ALL_4` — cả bốn Decision ID `AUTH`, `PRIVACY`, `CONTACT`, `OUTBOX` được duyệt; verdict `G5A_PASS`. |
| W2 | `APPROVE_NO_USE_EXCEPTION` — chấp thuận ngoại lệ Stitch no-use, không claim Stitch generation. |
| W3 | `APPROVE_77_ROWS_AND_7_SCREENS`. |
| v0.31/v0.32 | `ALLOWLIST=APPROVE`. |
| SRS | `ADOPT_V1.1` — adopt artifact hiện hữu, không đổi byte/hash. |
| VoiceOver | `G4C` — ngoài phạm vi và mẫu số G4B. |

Machine evidence:

- [G5A product approval reconciliation](../../../output-evidence/day38/final-20260722-1533/g5a-product-approval-reconciliation-20260722.json), SHA-256 `58F4D77F8D38940A08B0ABEAD13520D64624DBE045C1C086413AF3538F1BED2A`;
- verdict `G5A_PASS`;
- parent technical manifest SHA-256 `25B66518BB423898614582DA177BC581DD03AE704F7CA870CE4F45257ADEB9D6`.

Phạm vi UI chưa hoàn tất không làm thay đổi SRS adoption: W8 hiện
`102 PASS / 89 PLANNED` (82 CTA và 7 Android TalkBack); G4B còn chờ hai nhóm
này, post-change iOS proof và joint sign-off. VoiceOver được đóng riêng ở G4C.
Do đó Day 39 vẫn `NOT_STARTED / CLOSED` cho đến khi G4B PASS.
