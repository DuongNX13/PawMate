# Day 137 — Nguyên nhân blocker kéo dài

Ngày: 2026-10-05. Phạm vi: điều tra read-only source, gate, ledger và raw evidence hiện có; không chạy lại API/cloud, không sửa production hoặc đổi gate.

## Kết luận

Day 137 chưa đủ điều kiện PASS, nhưng bằng chứng không cho thấy toàn bộ sản phẩm hoặc Supabase đang hỏng. Nguyên nhân kéo dài chủ yếu là hợp đồng nghiệm thu chưa được cụ thể hóa hoàn chỉnh trước khi chạy; harness liên tục mắc lỗi cấu hình/fixture/oracle; và báo cáo tiến độ dùng những loại count khác nhau. Lượt cuối bị chặn ngay ở bootstrap của harness, chưa chạy testcase hay gọi cloud.

Đây là thiếu sót trong cách tổ chức và kiểm chứng công việc của agent, không phải vì người dùng chưa bấm Run hoặc chưa cho phép đủ lần. Không nên tiếp tục yêu cầu duyệt lại cùng phạm vi để giải quyết các lỗi harness đã được xác định.

## 1. Lỗi trực tiếp: bản correction không sửa đúng tầng lỗi

- `backend/scripts/day137-mediabytes-proof-r18b.ts:36` tạo `photoApp` với `nodeEnv=production`, nhưng đặt `supabaseUrl`, `supabaseAnonKey`, `supabaseServiceRoleKey` thành `undefined`.
- `backend/src/app.ts:143` gọi `validateAppConfig` trước khi dùng các gateway được inject.
- `backend/src/config/env.ts:381–390` từ chối production thiếu các trường này. Guard đang thực hiện đúng yêu cầu; không có căn cứ nới guard để test chạy.
- R18b bổ sung email/OAuth gateway nhưng vẫn xóa cấu hình, nên không thể vượt qua validation chạy trước nó.
- Hai `first-failure.json` của R18/R18b cùng ghi `ConfigError: Supabase email-verification configuration is required in production.`; raw kết quả có 0 case, 0 request và 0 cloud call.

Hai evidence gốc:

- `output-evidence/security/day137/d137-local-mediabytes-20261005-r18/first-failure.json`
- `output-evidence/security/day137/d137-local-mediabytes-20261005-r18b/first-failure.json`

Kết luận: TEST_DEFECT. Typecheck không chứng minh cấu hình runtime hợp lệ. Cần một preflight gọi đúng config/bootstrap branch, có kiểm thử tái tạo lỗi, trước khi tiêu tốn lượt DB/provider. Không được reset hoặc ghi đè envelope R18 đã đóng; việc đóng một lượt thất bại không đồng nghĩa nguyên nhân không thể sửa hoặc toàn Day bị khóa vĩnh viễn.

## 2. Chưa khóa hợp đồng nghiệm thu trước khi chạy

Roadmap gốc yêu cầu D137-T01 khóa coverage matrix trước acceptance, và V01 kiểm tra endpoint × role × resource state cùng expected fields/status và side effects.

Nhưng `output-evidence/security/day137/d137-preflight-20261002-r6/state-contract.json` vẫn ghi:

- `resourceStateContractComplete: false`.
- State families còn cần concrete payload/expected-field/SQL bindings.
- 549 requirements và 59 tên state không tự chứng minh mỗi state đã có fixture và oracle thực thi.

Gate R19 vẫn xác nhận `full_state_contract_complete: false`. Vì vậy không thể hiểu “còn 25 dòng baseline” là toàn bộ việc còn lại. Full state/privacy contract, đối chiếu quota và sign-off vẫn là nghĩa vụ riêng.

Nguồn: roadmap `docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md:298–330`; state-contract nói trên; gate R19.

## 3. Count tiến độ đã đổi ý nghĩa giữa các lượt

Ledger tại dòng 2655 ghi rõ từng đạt `325/325 status-compatible baseline` nhưng **zero complete explicit baseline field/state bindings**. Đây là phản hồi HTTP phù hợp, không phải full acceptance.

R19 hiện có `300/325 explicit_baseline_slice_bound`, còn 25 bindings. Hai con số dùng thước đo khác nhau; không phải 25 chức năng từng PASS sau đó cùng bị hỏng. Yêu cầu fields/state/effects vốn có từ roadmap, nhưng việc hiện thực hóa oracle bị làm muộn.

Roadmap còn giữ mô tả trạng thái ngày 02/10 với 315/325 status-compatible, trong khi gate ngày 05/10 dùng 300/325 bindings. Trạng thái không đồng bộ làm việc tiếp tục dễ dựa vào sai mức hoàn thành.

## 4. Nhiều lượt thất bại do harness, không phải sản phẩm

Các ví dụ đã có raw evidence và được ledger phân loại:

| Lỗi | Hệ quả | Nguồn ledger |
|---|---|---|
| Route template `includeDone` không được validator nhận | 335 runtime assertions PASS nhưng gói acceptance PARTIAL | dòng 2671 |
| Oracle sai success envelope và cách đọc timestamp UTC | Case bị báo lỗi dù lỗi nằm ở harness | dòng 2718 |
| Reset Redis chỉ phục hồi session, bỏ user-session index | Setup revoked sai; logout không tìm thấy session cần thu hồi | dòng 2798 |
| R18b vẫn bỏ cấu hình Supabase bắt buộc | Chưa chạy được một testcase | dòng 2836–2839 và first-failure |

Những lỗi này cần test preflight/fixture/oracle dùng chung. Tiếp tục sinh producer riêng rồi mới phát hiện lỗi ở lượt runtime làm tăng số lần dựng môi trường, chạy lại và đóng evidence mà không giải quyết đầy đủ hợp đồng nghiệm thu.

Có lỗi sản phẩm thật: hai adapter Prisma Decimal cho Nearby và Review. Ledger dòng 2754–2786 ghi reproduction, deviation, RED/GREEN và Vet 125/125 sau sửa. Không được phủ nhận giá trị các phát hiện này; cũng không được coi 25 bindings còn thiếu là 25 product defects đã được chứng minh.

## 5. Bằng chứng tốt tồn tại nhưng chưa đủ ghép thành kết luận cuối

R19 reconciliation đã kiểm tra 612 artifact lịch sử và giữ rõ các predicate có thể tái sử dụng:

- Private media: byte SHA/count, denial, SQL no-effect, public bypass và cleanup.
- Email verification: provider thành công, subject/user, SQL verified, replay deny và cleanup.
- Media upload: signed upload thật, sanitizer, derivative, SQL completion và cleanup.

Thiếu checkpoint headers/rows, full DTO/JWT/Redis effects hoặc proof trên source liên quan cuối không có nghĩa phải bỏ mọi bằng chứng cũ. Cần nối từng requirement với proof hợp lệ và chỉ chạy phần thiếu/bị ảnh hưởng, không suy từ hash sạch thành acceptance và cũng không chạy lại toàn bộ theo phản xạ.

Nguồn: `output-evidence/security/day137/d137-provider-reconciliation-20261005-r19/reconciliation.json` và `remaining-work.json` cùng thư mục.

## 6. Gate đang trộn các loại thiếu sót

R19 liệt kê chung baseline/state/sign-off, R18 correction exhausted, branch coverage và LSP unavailable. Cần tách:

1. Nghĩa vụ nghiệm thu sản phẩm chưa đủ proof: thực sự ngăn Day PASS.
2. Lỗi harness của một attempt: sửa bằng đúng nguyên nhân và kiểm thử; giữ lịch sử attempt thất bại.
3. Quality policy: branch coverage 69.13% là số liệu thật, cần áp hợp đồng coverage có thẩm quyền; không được tự miễn hoặc tự đổi metric.
4. Công cụ không có: LSP unavailable không tự chứng minh build/typecheck hoặc sản phẩm lỗi. Roadmap D137 không nêu LSP là điều kiện bắt buộc.

Report R5 trước đó đã bác bỏ việc tự dùng historical branch80 làm hard gate riêng D137 khi chưa xác định authority/metric, nhưng không miễn coverage chung trước merge. Cần phân xử một lần và ghi căn cứ, không để mỗi lượt tự diễn giải lại.

## Hướng xử lý dứt điểm, không mở rộng phạm vi

1. Hoàn thiện một acceptance matrix duy nhất từ yêu cầu gốc: mỗi requirement có fixture, expected status/fields/effects/privacy, source dependencies và proof còn thiếu. Phân biệt baseline 325 với state extensions; không đổi denominator theo lượt chạy.
2. Sửa bootstrap media harness với cấu hình production hợp lệ; không xóa khóa bắt buộc để ép local fallback. Preflight offline phải tái tạo lỗi cũ rồi PASS trên cấu hình sửa trước khi chạy DB/provider. Giữ nguyên guard production.
3. Tách private-media và review-photo setup để một bootstrap lỗi không chặn hai nhánh độc lập. Dùng chung fixture reset, response envelope, UTC và route normalization đã được chứng minh.
4. Ghép proof cũ ở mức từng predicate; chạy bổ sung đúng DTO/JWT/session/header/row/byte nghĩa vụ còn thiếu và revalidate quota journey có source bị ảnh hưởng. Không gán raw historical success thành current PASS nếu chưa đủ điều kiện tái sử dụng.
5. Chốt quality obligations có căn cứ, hoàn tất state matrix và sign-off; một final validator kiểm tra cả coverage, provenance, cleanup và acceptance. Kết quả hash/cleanup PASS riêng không phải Day PASS.
6. Đồng bộ gate/roadmap/ledger từ cùng kết quả cuối. D137 chưa PASS thì không mở Day kế tiếp. Theo roadmap hiện hành: D137 → D113–126 → D138–147; D138 còn cần D126 PASS.

Không có ETA chắc chắn từ count 300/325 vì full state contract chưa khóa. Không hứa “chạy thêm một lượt là xong”. Bước tiếp theo có thể kiểm chứng được là contract hoàn chỉnh và bootstrap regression PASS, không phải tiếp tục dựng môi trường với recipe R18b hiện tại.

## Kiểm tra độc lập và giới hạn

- Reviewer `/root/day137_independent_diagnosis`, cùng model, context mới `fork_turns=none`, chỉ đọc yêu cầu và source/evidence; không nhận lịch sử triển khai hay kết luận của tác giả trước khi gửi phát hiện đầu tiên.
- Reviewer độc lập xác nhận thứ tự `validateAppConfig` và lỗi xóa cấu hình ở R18b; xác nhận hai attempt 0 case/request/cloud và cleanup flags.
- Reviewer bị giới hạn sử dụng trước khi hoàn thành kiểm tra historical proof/state matrix. **Independent review toàn bộ chưa hoàn thành.** Các kết luận ngoài phát hiện trên là phân tích của agent chính dựa vào các raw anchors được liệt kê, không gán cho reviewer.
- Turn này không kiểm chứng live deployment/Supabase, không tạo dữ liệu, không sửa production hoặc nâng gate. Không quy kết sự cố cloud từ thất bại local bootstrap.
