# Day137 — Pet R10 đóng, Vet R11 phát hiện lỗi sản phẩm

Day137 **BLOCKED / IN_PROGRESS**, chưa đạt exit gate. Đã có **150/325** baseline bindings với proof field/effect; còn **175**. Không mở Day tiếp theo.

## Kết quả đã nghiệm thu

Pet R10b: **65/65 recipes PASS**, native exit **0**, **3124 assertions**, 69/150 request trong original runtime clock. DB4:4 suites/10 tests PASS,0skip. Bảy local validator tests PASS; counterfactual JSON-boundary old RED → new GREEN giữ riêng. Freeze251files; SQL/Redis0,owned storage removed và6/6cleanup. Chỉ local production handlers/SQL/storage sandbox, không thay provider proof.

## Blocker mới và nguyên nhân đã xác minh

Vet R11 dừng ở `D137-R11-nearby-baseline-anonymous`: **25PASS,1FAIL,99NOT_RUN** trên125recipes, native exit **1**,30/220requests,cloud0. Không bind thêm40baseline Vet từ lượt chưa hoàn tất.

SQL `vets.average_rating` của fixture Nearby là **5** nhưng response200 **không có `averageRating`**. Adapter `PrismaVetNearbyStore.readNumber` chỉ nhận number/string. Giá trị NUMERIC của Prisma là Decimal object; adapter biến nó thànhnull rồi summary loại trường khỏi JSON. Controlled reproduction dùng installed Prisma.Decimal5.00 và production adapter trảnull; number5 và string5.00 đều trả5. Reproduction cũng cho thấy DB-backed detail có cùng lỗi mapping, nhưng chưa claim một HTTP detail failure hoặc cloud deployment.

Đây là **PRODUCT_DEFECT**, không phải sai oracle. Giữ nguyên assertion `NEARBY_REAL_GEO_EXACT` và first failure; không sửa expected thành thiếu rating để lấy xanh.

## Phạm vi / cleanup / provenance

R11 envelope **CLOSED_FROZEN** do product defect, runtime corrections0, không resetclock. Source1105 và historical3172files không đổi. Freeze134files, second hash read đạt. SQL/Redis0,owned storage removed,6/6cleanup; readback mới xác nhận ports55447/56387 trống,owned PIDs không tồn tại,data directory đã xóa.

Diagnostic ban đầu dùng constructor.name bị minify thành`i`, nên exit1; đã giữ log. Một correction TEST_DEFECT dùng `Decimal.isDecimal` native0, focused tsc0. Diagnostic exit0 chỉ nghĩa **tái hiện thành công lỗi**, không phải product PASS. Không sửa production/schema/mobile/config/flags/lockfile hoặc cloud.

Raw evidence: `d137-petrest-20261002-r10/` acceptance/bindings/freeze; `d137-vetlocal-20261005-r11/` product-defect,acceptance-validation,cleanup-provenance-validation,envelope-closure,evidence-manifest; `d137-local-vetlocal-20261005-r11/` raw HTTP/SQL vàfirst-failure. Các reference có bytes/hash; oldgates/evidence giữ nguyên.

## Bước tiếp theo chính xác

Đã xin approval cho `D137-vet-decimal-deviation`: chỉ sửa adapter Decimal + regression test đỏ/xanh; không đổi schema/API/mobile/flags/cloud. Sau approval phải khóa rollback/source delta mới, giữ manifest trước sửa và chạy lại Vet bằng envelope riêng cho source đã sửa, không kéo dài lane đã đóng.

Còn175baseline: AdoptionChat20,Adoption25,Auth35,Rescue50,Vet45 (trong đó provider photo upload5 chưa có local substitute). Full applicable states/early-security signoff vẫnOPEN. Roadmap đã xác minh: **D137PASS → D113–126 → D138–147**; D138 cầnD126PASS nữa.

Không có fresh full-backend build/lint/coverage/dependency audit trong lượt diagnostic-only này. LSP không cài; native diagnostic/typecheck đủ cho xác minh nguyên nhân nhưng không thay regression sau fix.

Rule retrospective: oracle đã bắt đúng mất dữ liệu tại Decimal boundary; bài học cần hiện thực bằng regression test trong deviation, không thêm permanent rule trùng gate đỏ/xanh hiện có.
