# Day114 — ST-01..ST-14, owner và oracle

Nguồn nghiệp vụ: SRS v1.2, `State_Coverage` bản đọc-only Day81; map lịch sử không bị ghi đè. Nguồn implementation là Flutter hiện hành, không phải template state gallery. Đây là gate IMPLEMENT Stage F; cross-owner matrix 36 states thuộc TEST Day116. “PASS một state” không có nghĩa đã chạy mọi tổ hợp owner/device/cloud của state đó.

| ID | Owner nghiệm thu trực tiếp | Trigger và recovery đã kiểm tra |
|---|---|---|
| ST-01 | Home / shared Pet List | Request không có HTTP response → offline → Thử lại gọi request mới; nav giữ geometry. Cache không có trong fixture nên không tạo CTA dữ liệu đã lưu giả. |
| ST-02 | Home / shared Pet List | HTTP503 → error, không gán offline; Thử lại gọi request mới và hồi phục. |
| ST-03 | Health Timeline | Future pending → skeleton → empty result; nav không dịch. Pet Home/List, Rescue Home và Adoption Deck đã reuse skeleton hiện hành. |
| ST-04 | Health Timeline, Pet Home, Health Hub | Pet collection loaded-empty → thêm hồ sơ; Health không mở form event khi chưa có pet. Health Hub không hiện badge “Khỏe mạnh” khi chưa có hồ sơ; CTA tạo pet đã test ở standard/small-text2. |
| ST-05 | Rescue Home target-enabled | Nearby loaded-empty → Báo mất đi đúng route hiện có; không đổi production flags. Rescue Map có empty/filter-clear riêng, không tạo ca giả. |
| ST-06 | Vet List, shared finder session | Search + 24/7 không kết quả → Xóa bộ lọc; query/filter thực được reset, API refetch. Vet Map tiếp tục dùng finder session và recovery sẵn có. |
| ST-07 | Login → actual Home | Login + secure session save thành công → /pets; destination là production PetHomeScreen. Không dựng success template riêng. |
| ST-08 | Login | Sai thông tin → inline error, giữ email/password → Thử lại → successful response; 320×568/text2 cuộn tới error và CTA. |
| ST-09 | Register → OTP | Test registration chứng minh identity/route/verification/resend window; test OTP thật chứng minh countdown/resend controls. Screenshot là checkpoint OTP, không được gọi là một E2E register journey duy nhất. |
| ST-10 | Register | Duplicate email → field error, giữ input; đổi email → bỏ lỗi và enable CTA, không tự submit lại. |
| ST-11 | Notification Preferences | Save → persisted source → success toast → reopen với giá trị mới. Form Pet/Health/Reminder/Privacy/Profile/Case Status dùng mutation owners hiện hành; full suite bảo vệ các flow đó. |
| ST-12 | Preferences + Rescue draft | Save error → draft/live-region + retry. Rescue giữ local media khi Continue/save; tránh stale-session response và sai draft identity/version. |
| ST-13 | Lost Info Form | Publish error sau Review → Đăng lại / Lưu nháp. Save-only không upload, không publish, không clear media. Hai viewport, touch target ≥48dp, live-region. |
| ST-14 | Adoption Request Form | Submit → confirmation; cả hai CTA đến đúng Chat/thread và My Requests. Destination placeholders chỉ là route oracle; screenshot confirmation dùng owner widget thật. |

## Applicability và vùng không claim

- P1-01 là onboarding local/SharedPreferences, không có remote request để gán ST-01/02/03 network. Không tự thêm connectivity dependency. Tests local persistence/loading của form giữ nguyên.
- P2-13 Health Hub dùng bundled editorial/local pet projection. Không tạo remote knowledge API hoặc trạng thái mạng giả. Pet quick-add là recovery hiện có khi chưa chọn pet.
- P1-06 là form tạo pet, recovery destination của ST-04; không thêm empty-collection overlay chặn chính form.
- P1-16 dashboard read-only không sở hữu mutation; trạng thái save thuộc Profile Controls/Privacy/Notification forms thực tế.
- Permission, native TalkBack/IME, iOS, live map/cloud và các owning-screen combinations chưa chạy trong widget lane này không được gắn PASS hệ thống. Các test text scale/keyboard dùng Flutter simulated insets và semantics, không phải Android system UI.
- Media “giữ bản nháp” bảo vệ same-session local selection. Không claim khôi phục local file descriptors sau process restart; backend chỉ lưu private draft fields và uploaded media IDs.
- Năm anchor, bottom-nav asset/geometry, router, backend/API, production flags, assets, lockfiles và historical gates giữ nguyên.

## Regression và giới hạn quality

RED/GREEN thực: core state gaps, media mất khi Continue, missing retry/save recovery, login retry copy, Health Hub empty-pet false healthy badge. Controlled guard mutation RED hai assertion → restored guards GREEN hai assertion. Compilation/CLI errors không tính RED behavioral.

Các testcase mới là behavior/edge proof; những test không có counterfactual riêng không được dùng để claim đã tái hiện một bug cũ. Không có reviewer độc lập hoàn thành: các dispatch trước đó hết account usage; không retry, không dùng tác giả tự-review làm independent signoff. Self-check + deterministic validators được ghi riêng.

Dart cyclomatic-complexity scanner và native assistive-device checks chưa có proof trong lane; không ghi PASS giả. Backend complexity/security/DB proof chỉ reuse sau exact input equivalence, không bao phủ các Flutter changes. Một integration logout/backend skip đã tồn tại được khai báo, không tính vào PASS count. Đây không phải release approval; Day115 chỉ ready sau gate Day114 hợp lệ.
