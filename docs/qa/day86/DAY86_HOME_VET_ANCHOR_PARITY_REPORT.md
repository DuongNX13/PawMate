# Day 86 — Home/Vet Anchor Runtime Parity

**Ngày thực thi:** 2026-08-27  
**Dependency:** `F0-FOUNDATION-20260827` — PASS  
**Kết luận:** **PASS**  
**Gate kế tiếp:** Day 87 — READY, chưa `IN PROGRESS`

## 1. Phạm vi đã thực hiện

- Home P1-07: bổ sung ảnh phòng khám từ asset repo, giữ crop tâm bằng
  `BoxFit.cover`, đổi rating sang `Google` + `★ 4.8` và bỏ review count.
- Home P1-07: card phòng khám giữ CTA `Gọi ngay`; CTA và adoption teaser không
  thay đổi destination/handler.
- Vet P1-08: revalidate thay vì sửa source vì runtime hiện tại đã khớp anchor:
  map là visual stage lớn, clinic card compact, có info/call/directions.
- Bottom navigation và bảy repo navigation assets không bị sửa.

Production drift đúng một file allowlisted:
`mobile/lib/features/pets/presentation/pet_list_screen.dart`.

## 2. Counterfactual và blocker closure

| Proof | RED trước fix | GREEN sau fix |
|---|---:|---:|
| Clinic image/rating anchor contract | exit 1 | 2/2 PASS |
| Rating ở 320×568, text scale 2.0 | full suite exit 1, overflow 2px ở 3 cases | Pet Home 20/20 PASS |

Lỗi toolchain đầu tiên không phải lỗi sản phẩm: hook `objective_c` cắt đường dẫn
Flutter có khoảng trắng tại `D:\My`. Correction duy nhất dùng junction đã có
`D:\mp`; kết quả lỗi ban đầu vẫn được giữ trong evidence, không bị che giấu.

## 3. Kết quả kiểm thử

| Gate | Kết quả |
|---|---|
| Focused Home + Vet | 16/16 PASS |
| Pet Home large-text/navigation | 20/20 PASS |
| Home/Profile golden suite | 11/11 PASS |
| Vet golden suite | 9/9 PASS |
| Flutter analyze | exit 0, no issues |
| Full Flutter regression | 768 PASS, 1 intentional local-backend skip, 0 fail |
| Production validator | 396/396 files, 1 expected drift, 0 unexpected/add/remove |
| Protected navigation | drift 0 |

Test tích hợp logout cần backend local đã có live proof riêng ở closure Day 84;
skip trong suite mặc định không được dùng thay cho proof đó.

## 4. Original-size visual review

Đã kiểm tra trực tiếp các ảnh Home và Vet tại 320×568, 390×844 và 430×932.

- Không text overflow hoặc wrap bất thường.
- Focal crop pet/clinic nằm đúng tâm.
- Không CTA thiếu/thừa; card clinic Home/Vet đúng mật độ đã duyệt.
- Map Vet giữ đủ vùng hiển thị và card không che bottom navigation.
- Bottom navigation nằm sát physical bottom, active capsule và Rescue shield giữ
  nguyên source code-owned.

Manifest ảnh chứa byte count và SHA-256 tại
`output-evidence/ui-v033-v034-runtime/day-86/windows/screenshots/manifest.json`.

## 5. Boundary và residual risk

- Không sửa business logic, API, route, schema, backend, Android/iOS native.
- Hosted iOS compile/render và VoiceOver vẫn thuộc G4C Day 118–124; không phải
  blocker Day 86 và không được claim từ Windows lane.
- Android APK không chạy lại trong Day 86 vì contract chỉ thay widget Home và
  toàn bộ analyze/widget/golden/full-regression đã PASS; platform build không
  được dùng làm bằng chứng thay thế cho visual parity.

## 6. Evidence

- Contract: `docs/management/contracts/day86/day86-contract.json`
- Validation: `output-evidence/ui-v033-v034-runtime/day-86/windows/day86-validation.json`
- Screenshots: `output-evidence/ui-v033-v034-runtime/day-86/windows/screenshots/`
- RED/GREEN và raw command logs:
  `output-evidence/ui-v033-v034-runtime/day-86/windows/`

