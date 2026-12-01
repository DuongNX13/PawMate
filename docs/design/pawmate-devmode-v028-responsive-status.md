# PawMate Dev Mode v0.28 Responsive Status

Generated: 2026-07-13T12:49:52.872Z

## Kết quả

Phạm vi v0.28 chỉ gồm 5 màn chính: P1-07, P1-08, P1-12, P1-16, P2-01. Các màn phụ không nằm trong proof này và sẽ scale sau từ UI đã phát triển.

Generator đã đo lại HTML ở 360x800, 412x915, 430x932 và tạo native editable frame cạnh reference render đúng viewport. Không kéo giãn PNG 390.

Bottom-nav audit: 15/15 PASS; 0 FAIL.
Typography/overflow audit: 15/15 case không có hard text issue; intentional horizontal clips được ghi riêng: 9.

Independent full-size visual review: 15/15 PASS. P1-07/360 adoption text cách nav 7px; P1-08/360 các cặp `Bật/ngay`, `Gọi/ngay`, `Chỉ/đường` đều là native TEXT riêng và cùng trục giữa.

## Tóm tắt

- Figma section: `PawMate Native Editable Rebuild v0.28 - Responsive Core Screens 360 412 430 - TRUE EDITABLE`
- Section id: `426:8956`
- v0.27 source section giữ nguyên: `382:87177`
- Screen × viewport: 15
- Native status pass: 0
- Native status warn: 15
- Fail: 0
- Blocked: 0
- noFullPngTruth pass: 15/15
- Hard text issues: 0
- `WARN_VISUAL_DIFF` chỉ là sai khác pixel với raster reference; không phải hard text/nav failure.

## Matrix

| Screen | Viewport | Native status | Nav | Diff % | Text | QA issues | Intentional clips | Native frame |
|---|---|---|---|---:|---:|---:|---:|---|
| P1-07 | 360x800 | WARN_VISUAL_DIFF | PASS | 18.3146 | 26 | 0 | 1 | 426:8963 |
| P1-07 | 412x915 | WARN_VISUAL_DIFF | PASS | 16.3123 | 27 | 0 | 1 | 426:9031 |
| P1-07 | 430x932 | WARN_VISUAL_DIFF | PASS | 16.6094 | 27 | 0 | 0 | 426:9102 |
| P1-08 | 360x800 | WARN_VISUAL_DIFF | PASS | 26.6809 | 28 | 0 | 2 | 426:9173 |
| P1-08 | 412x915 | WARN_VISUAL_DIFF | PASS | 32.7821 | 25 | 0 | 1 | 426:9254 |
| P1-08 | 430x932 | WARN_VISUAL_DIFF | PASS | 32.5289 | 25 | 0 | 1 | 426:9333 |
| P1-12 | 360x800 | WARN_VISUAL_DIFF | PASS | 9.5285 | 26 | 0 | 1 | 426:9412 |
| P1-12 | 412x915 | WARN_VISUAL_DIFF | PASS | 12.5956 | 27 | 0 | 1 | 426:9479 |
| P1-12 | 430x932 | WARN_VISUAL_DIFF | PASS | 14.2754 | 27 | 0 | 1 | 426:9548 |
| P1-16 | 360x800 | WARN_VISUAL_DIFF | PASS | 7.183 | 17 | 0 | 0 | 426:9618 |
| P1-16 | 412x915 | WARN_VISUAL_DIFF | PASS | 16.0889 | 19 | 0 | 0 | 426:9670 |
| P1-16 | 430x932 | WARN_VISUAL_DIFF | PASS | 18.8464 | 19 | 0 | 0 | 426:9731 |
| P2-01 | 360x800 | WARN_VISUAL_DIFF | PASS | 10.1969 | 17 | 0 | 0 | 426:9791 |
| P2-01 | 412x915 | WARN_VISUAL_DIFF | PASS | 12.038 | 24 | 0 | 0 | 426:9836 |
| P2-01 | 430x932 | WARN_VISUAL_DIFF | PASS | 11.7245 | 25 | 0 | 0 | 426:9895 |

## Guardrails đã port

- Bottom nav giữ đúng Home / Vet / Health / Rescue / Profile.
- Source nav cũ được lọc trước khi sinh nav chuẩn; CTA ngoài nav không bị lọc theo tag button chung.
- Active tab của 5 màn chính map theo Home / Vet / Health / Rescue / Profile từ rule v0.27.
- P1-07/el-064 tiếp tục dùng raw remote image để tránh bake badge/text vào bitmap.
- Text giữ source line-count/Range geometry; không còn blanket +28px và không clamp child text theo mép viewport.
- Inline icon/chevron dùng content lane; fixed nav được render sau content để che đúng safe area.
- P1-08/360 CTA hai dòng dùng từng native TEXT line riêng và canh cùng trục giữa, không phụ thuộc text-align bị bridge bỏ qua.
- P1-07 flattened clinic raster bị loại; P1-08 dùng map backdrop không có baked text.
- Reference responsive chỉ nằm ở frame khóa cạnh bên, không xuất hiện trong NativeEditable frame.
- `WARN_VISUAL_DIFF` chỉ ghi nhận sai khác pixel với reference; hard layout/nav/text failures được tính riêng.
