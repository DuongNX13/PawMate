# Day 72 — Android Edge Fix, Verify và Integration

## Kết quả

Day 72 **PASS / RELEASE GATE PASS**. Defect `D71-P1-001` đã đóng:

- `GET /adoption/requests` yêu cầu auth, trả dữ liệu server-authoritative và
  `Cache-Control: no-store`.
- Kết quả `data=[]` hiển thị đúng `ST-20 - Empty My Adoption Requests`.
- CTA `Khám phá bé cần nhận nuôi` quay về `/adoption`.
- Không tạo danh sách giả ở local, không migration, không đổi dependency hay
  feature flag.
- P0/P1 còn mở: `0/0`.

Lịch sử Day 71 vẫn giữ `31 PASS / 1 FAIL`. Lần full gate đầu của Day 72 cũng
được giữ nguyên `FAIL`, `retries=0`: golden P2-09 phát hiện CTA route-entry
mới. Addendum chỉ mở đúng test/golden P2-09; ảnh actual/diff được review trước
khi cập nhật. Lần chạy sau là full rerun sau remediation, không phải retry của
command đã fail.

## Traceability

| Gate | Kết quả | Artifact |
| --- | --- | --- |
| Backend focused | 33/33 PASS | `output-evidence/day72/day72-focused-gates-result.json` |
| Mobile affected | 88/88 PASS | `output-evidence/day72/day72-focused-gates-result.json` |
| Adoption module | 114/114 PASS | `output-evidence/day72/day72-focused-gates-result.json` |
| Full mobile | 658 PASS + 1 intentional skip | `output-evidence/day72/day72-full-gates-result.json` |
| Mobile line coverage | 13041/15438 = 84.47% | `output-evidence/day72/day72-mobile-lcov.info` |
| Full backend | 348 PASS + 10 configured skip | `output-evidence/day72/day72-full-gates-result.json` |
| Analyze/lint/build/Prisma/audit | PASS, exit 0 | `output-evidence/day72/day72-full-gates-result.json` |
| Live API | 401/200, `no-store`, 0 request | `output-evidence/day72/day72-live-api-proof.json` |
| Source allowlist | 11 production changes, ngoài allowlist 0/0 | `output-evidence/day72/day72-source-allowlist-verification.json` |
| First-run archive | Immutable FAIL, retries 0, 14 artifacts | `output-evidence/day72/day72-full-gates-first-run-archive.json` |
| Teardown | Fixture sạch; 3 port STOPPED; emulator không còn | `output-evidence/day72/day72-teardown.json` |

## Exact Android proof

| Hạng mục | Kết quả |
| --- | --- |
| APK | `6fa0c4857571bb5f06a451467bb8fbb325f89e2f537c1931fbfad22ce32e8795`, 167820575 byte |
| Asset contract | 33 Flutter assets; Material Icons; 4 Be Vietnam Pro; 21 app assets |
| Device | Android 15/API 35, x86_64, 1080x2400, 420dpi |
| Journey 1 | Home -> Adoption PASS |
| Journey 2 | Adoption -> My Adoption Requests -> ST-20 PASS |
| Journey 3 | ST-20 CTA -> Adoption PASS |
| Stability | 0 fatal/ANR |
| ST-20 screenshot | Valid PNG, SHA-256 `ce6d39a90b2a2c95363209183cb8593c7f63c4a2f6bdd27c7bbc3d97e8fdab0b` |

Golden P2-09 mới có CTA compact cùng hàng với title ở text scale thường,
không làm mất top bar, mô tả, profile card, action controls hoặc bottom nav.
Test bổ sung chứng minh CTA còn đọc được, trong viewport và không overflow ở
text scale `2.0`.

## Safety và exit

- Day 71 evidence/gate không thay đổi.
- Schema, migration, package lock, config và feature flags giữ nguyên.
- Golden addendum chỉ cho phép đúng hai file; verifier cuối PASS.
- Fixture chỉ là dữ liệu test; không lưu token/mật khẩu; reusable QA user được
  giữ lại.
- Hosted iOS/G4C không thuộc Android Day 72 và không được claim trong lane này.

Day 72 hoàn tất; không còn blocker P0/P1 từ Day 71.
