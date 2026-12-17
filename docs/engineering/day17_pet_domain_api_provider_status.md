# Day 17 - Pet Domain/API/Provider Contract

Status: `PASS`

## Kết quả

Day 17 đã khóa contract Pet dùng chung cho P1-05, P1-06, P1-07, P1-12/13/14 và P1-16. Không còn blocker P0/P1 trước Day 18.

Các lỗi gốc đã được xử lý:

- Bỏ hai pet fixture khỏi cache production; thiếu phiên đăng nhập trả `AUTH_REQUIRED/401` thay vì dữ liệu mẫu.
- Thêm API mobile cho get/update/delete/photo; response và error envelope khớp backend.
- Khóa field P1-06: tên, loài, giống, màu bắt buộc; ngày sinh/cân nặng/microchip tùy chọn và không sinh giá trị giả.
- Đồng bộ uniqueness microchip giữa service và Prisma theo phạm vi toàn cục.
- Upload ảnh bắt buộc có bytes hợp lệ; lỗi storage trả `PET_015/503` và không publish URL giả.
- Thêm cache/selected-pet/draft theo auth session; create/update/delete tự đồng bộ selection.
- Nếu profile đã lưu nhưng upload ảnh lỗi, giữ profile và draft để user retry.

## Contract và code

- [Pet contract](../architecture/pet_profile_data_contract.md)
- [Machine contract](../architecture/pawmate_pet_domain_api_provider_contract_v1.json)
- [Breaking-change report](../architecture/pawmate_pet_contract_change_report_v1.md)
- [OpenAPI](../architecture/openapi.phase1.yaml)
- Backend: `backend/src/services/pets/pet-service.ts`, `backend/src/routes/pets.ts`, `backend/src/repositories/prisma-pet-store.ts`.
- Mobile: `mobile/lib/features/pets/domain/pet_profile.dart`, `data/pet_api.dart`, `application/pet_list_provider.dart`, `application/pet_form_draft_provider.dart`.

## Verification

| Gate | Kết quả |
|---|---|
| Backend focused Pet | 2 suites, 10 tests PASS |
| Backend full regression | 17 suites, 92 tests PASS |
| Backend build/lint | PASS/PASS |
| Backend production dependency audit | 0 vulnerabilities |
| Mobile model/provider contract | 9 tests PASS |
| Mobile Pet navigation | 13 tests PASS |
| Mobile full regression | 201 tests PASS, 1 intentional skip |
| Flutter analyze | 0 issues |
| Runtime HTTP smoke | 11/11 PASS: auth, CRUD, unauthorized, invalid photo, valid photo asset, delete |

Evidence chính:

- [QA manifest](../../temp/proof/day17_20260715/day17_qa.json)
- [Runtime smoke](../../temp/proof/day17_20260715/runtime/pet-runtime-smoke.json)
- [Test logs](../../temp/proof/day17_20260715/logs)

## Rủi ro còn lại

- Prisma enum vẫn chứa `bird/rabbit` từ schema cũ. Repository chuẩn hóa bản ghi legacy thành `other`; không mở lại hai giá trị này cho create/update API.
- Upload profile và ảnh là hai request nên có partial-success state. Đây là hành vi có chủ đích và Day 18 phải hiển thị thông báo retry ảnh, không rollback pet đã lưu.

## Sign-off

Day 17 đạt Definition of Done. Có thể mở Day 18 để hoàn thiện P1-05/P1-06 trên contract đã khóa.
