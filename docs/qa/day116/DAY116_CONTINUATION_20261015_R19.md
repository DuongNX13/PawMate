# Day116 R19 — Rescue Map recovery

15/10/2026. **Progress only / Day116 BLOCKED; Day117 NOT_STARTED.**

## Kết quả đã kiểm chứng

- Đóng ba binding ST-02/P2-05, ST-05/P2-05 và ST-23/P2-05 ở phạm vi widget production với API/location/canvas doubles khai báo rõ. Ma trận sau R19: **122 TESTED +5 NOT_APPLICABLE_VERIFIED +22 REVIEW_REQUIRED +1 RECONCILIATION_REQUIRED =150; còn23 mục**, cộng final source/reference/visual equivalence.
- D116-P09 CLOSED_WIDGET_SCOPE: empty map mặc định có CTA **Báo mất** tới Rescue Create thật. Chỉ hiển thị **Xóa bộ lọc** khi đang lọc; thao tác reset tạo query không còn species và khôi phục ba ca fixture. Không thêm bán kính mới, không sửa API, provider, router, guard, flags hoặc business logic.
- Retry503 giữ nguyên nội dung query và location; map-unavailable giữ selection/list. Tải lại chỉ rebuild canvas, không gọi GPS/API thêm; card thực mở case detail đúng ID.
- **12 focused PASS;191 affected PASS;1.225 full PASS +1 existing skip;276 current Node PASS/0skip; analyze exit0; APK debug mới build exit0.** Full có coverage; tỷ lệ và APK SHA/bytes nằm trong manifest/gate khi publication hoàn tất.
- 27 capture triplets thuộc `captures-final-proof`, ở320×568/text1/1.3/2. CTA được cuộn vào viewport, hit-test, vùng chạm≥48dp, có semantic name và tap action trước thao tác. Đây không phải native TalkBack/GPS/live tile hay independent review.

## RED/GREEN và giới hạn

1. `map-state-red-r19` giữ sáu failure đầu tiên: ba query-object identity assertions là TEST_DEFECT, ba thiếu Báo mất là product defect. Oracle sửa đúng một lần sang so sánh `toQueryParameters()`, không sửa expected query.
2. `map-oracle-red-r19`:6PASS/3FAIL, chỉ còn ST05 thiếu CTA. Ledger deviation D116-P09 và exact dirty preimages được lưu trước production correction.
3. `map-green-r19`:9PASS. Thêm ba filtered-reset regression; final proof12PASS.
4. `counterfactual-r19`: khôi phục có kiểm soát action Xóa bộ lọc tại default empty state làm ba test ST05 đỏ vì default no-op control xuất hiện. Khôi phục fixed source rồi `map-final-proof-r19`12PASS. Raw logs/preimage/mutant/fixed snapshots giữ nguyên; không xóa first failures.

SELF_CHECK hình gốc text2 xác nhận CTA sau scroll không bị che; header Rescue Map vẫn cắt dòng tiêu đề và state message có ellipsis. Cụm navigation text2 ở các ảnh R18 vẫn wrap không đẹp. Không nâng các ảnh này thành visual acceptance. R5 historical source-body validator chưa được giải quyết; R17 Login branch và H05/H12/H16 lịch sử vẫn STOPPED, không retry hoặc đổi thành PASS.

## Phạm vi và rollback

Production chỉ thay `rescue_map_screen.dart`; thêm một test file. Source709 fingerprint `352ac2aed88c98b21035298464102adbd8d4f1e036e04efb1bcfd15297f14ebd`. SRS, locks, backend, auth, route guards, flags, nav/shield/assets và mọi protected input còn lại phải khớp baseline trước publication. Rollback từ exact dirty preimage trong `p09-red-source`; không dùng HEAD/reset.

Local-only: không tạo cloud fixture/service/emulator/alias hoặc đổi system settings. Publication phải xác minh writer đã terminal, không còn Flutter tester/Dart PawMate thuộc run, ổn định hash/bytes. LSP TypeScript không được cài trong môi trường; dùng `node --check` và276 deterministic tests, không nâng toolchain. Không chạy lại dependency audit vì không thay dependency, persistence hoặc runtime wiring.

## Tiếp theo

Xử lý23 binding còn mở theo nguồn SRS/owner, không dùng full-suite count làm proof thay thế. Ưu tiên not-found/detail và permission/media flow; phân giải các mapping Health Hub/preferences/comment filter bằng raw SRS. Final visual/source equivalence, C03/C04/C05 và các nhánh harness thiếu proof phải được đóng trước Day116 exit. Không mở Day117.

Evidence: [R19 raw evidence](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r19>), [Regression test](<D:/My Playground/PawMate/mobile/test/features/rescue/day116_map_state_recovery_test.dart>), [Completion plan](<D:/My Playground/PawMate/docs/qa/day116/DAY116_COMPLETION_PLAN_20261014.md>).

Rule retrospective: dùng các rule hiện có về pre-fix RED, giữ first failure, exact scoped deviation và partial≠PASS; không cần thêm permanent rule/memory.
