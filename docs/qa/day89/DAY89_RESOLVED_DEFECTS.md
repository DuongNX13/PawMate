# Day 89 — Resolved defects

| Finding | Trước sửa | Sau sửa | Counterfactual | Trạng thái |
|---|---|---|---|---|
| `D88-VIS-001` — Profile 360px ngắt email sau dấu chấm | `duong.ngo@example.` / `com` | `duong.ngo@example.com` trên một dòng tự nhiên, không clipping/ellipsis | RED exit `1` → GREEN exit `0` | RESOLVED |

## Phạm vi sửa

- Production: chỉ `profile_screen.dart` theo allowlist.
- Test: thêm assertion dựa trên `RenderParagraph.didExceedMaxLines` và chiều cao
  một dòng ở 360px.
- Golden: cập nhật đúng hai endpoint cùng breakpoint chiều rộng 360:
  `360x800` và `360x844`.
- Không sửa bottom navigation, router, CTA, business logic hoặc API contract.

## Residual

Không còn P0/P1. Design/Product sign-off đã APPROVED và `A0-ANCHORS` hiện active
cho các Day 90+.
