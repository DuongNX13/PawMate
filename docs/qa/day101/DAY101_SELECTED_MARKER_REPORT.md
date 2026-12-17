# Day 101 — DT-05 Rescue selected-marker contextual card

Kết quả kỹ thuật: **PASS — D101-EXIT-20260904**. Day 102 đủ điều kiện bắt đầu; chưa triển khai trong lane này.

## Phạm vi và implementation

- Marker của map preview có vùng chạm 48×48, label tên ca/trạng thái/khu vực ước tính và selected semantics. Tap marker chỉ chọn dữ liệu đang có, không gọi detail API.
- Đã sửa geometry khi có 4–5 ca: công thức wrap cũ làm marker 5 chồng marker 1; bố trí mới giữ cả năm hit target tách biệt. Controlled mutation khôi phục công thức cũ làm test FAIL (`marker-overlap-red`), bản sửa chạy GREEN trong full regression.
- Card dùng token/component PawMate, hiển thị tên, ảnh hoặc placeholder thú cưng, giống/tuổi, khu vực công khai, trạng thái và CTA `Xem chi tiết`. Nút đóng có tooltip/semantic label.
- Card nằm trong luồng cuộn dưới map, không overlay marker hoặc navigation. Màn nhỏ dùng text wrapping và scroll, không truncate CTA.
- `push('/rescue/:caseId')` tới P2-04; Back giữ selection, scroll và bộ lọc. Router và navigation source không sửa.
- P2-04 sử dụng error/recovery 404 hiện có. Khi refresh làm ca được chọn biến mất, Home hiển thị recovery trước empty state, không còn CTA vào ca thiếu.
- Production flags và API/data model giữ nguyên. Map preview vẫn là sơ đồ ước tính hiện có, không claim tọa độ/live map; real location picker thuộc Day 103.

## Verification

Các lệnh chạy từ mobile qua mapping tạm `P:` để tránh lỗi native-assets với đường dẫn có khoảng trắng; runner ghi stdout/stderr/exit riêng và xóa mapping khi kết thúc.

| Gate | Bằng chứng |
|---|---|
| Counterfactual | `focused-red-valid`: executable RED exit 1 trước implementation; GREEN `focused-verified` |
| DT-05 | 5 test: năm marker không chồng vùng chạm; select/close/semantics; detail→Back context; deleted detail; refresh removes selected case + 320×568/text 2 |
| Rescue module | 98 tests PASS trước final test API cleanup |
| Full regression + coverage | 797 PASS + 1 conditional skip; 85,92% line coverage (14849/17283), exit 0 |
| Visual | 3 golden mới; toàn bộ golden cũ cũng chạy trong full regression; review original-size 3/3 |
| Build/analyze | `android-final-build` và `analyze-final-verified` exit 0; SHA-256 trong manifest |
| A0 | 7 file protected giữ exact hash; Rescue Home là delta Day 100/101 được scope cho phép; không rebaseline |

## Giới hạn và residual risk

- Navigation A0 ở text scale 2.0 vẫn có nhãn xuống hai dòng; không thay cụm đã khóa. Đây không phải claim toàn bộ UI đã đạt pixel parity/accessibility.
- Không chạy Android/iOS device journey, TalkBack hoặc VoiceOver trong Day 101; APK build không được xem là runtime proof.
- Test logout cần backend vẫn conditional skip như baseline; dependency audit không chạy lại vì không thay dependency.
- Không commit/push, không cập nhật Figma/SRS hoặc mở production feature flags trong lane này.
- Codex local HarnessAudit healthy/0 findings; không có story Day 101 trong task ledger này. Gate dự án dùng test/result manifest, không dùng harness dashboard làm product proof.

## Bàn giao

`output-evidence/ui-v033-v034-runtime/day-101/windows/day101-validation.json` là manifest kết quả và SHA-256. Rollback chỉ hai source files từ thư mục `baseline` trong evidence, không dùng git reset trên dirty tree.
