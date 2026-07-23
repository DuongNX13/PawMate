# Day 42 — Rescue Core Feature Test

Ngày kiểm thử: 2026-07-23  
Phạm vi: P2-01 đến P2-04  
Kết luận: **PASS_WITH_DEFECT_FOUND**

## Kết quả

- Luồng list → detail chạy qua màn thật và router thật: PASS.
- Functional/negative/state/offline/media/location/privacy/visual/navigation:
  đã có trace trong matrix.
- Mobile focused: 112 PASS, 1 FAIL.
- Mobile full: 448 PASS, 1 intentional skip, 1 FAIL.
- Backend Rescue/API focused: 153 PASS, 8 opt-in DB tests chưa chạy.
- Backend full: 239 PASS, 8 opt-in DB tests chưa chạy.
- P0: 0.
- P1: 1 — `RC-D42-001`, published draft bị giữ lại khi mở create flow mới.

## Ranh giới bằng chứng

`localhost:5432` không lắng nghe trong lane Day 42. Vì vậy 8 test persistence
opt-in được ghi đúng là `NOT EXECUTED`, không đổi thành PASS. Schema/backend
không đổi từ Day 38, nên artifact chain Day 38 tiếp tục hỗ trợ parity dưới trạng
thái `PASS_BY_UNCHANGED_ARTIFACT_CHAIN`; Day 42 không claim fresh cloud write.

Production flags giữ `rescueBrowse=false`, `rescueCreate=false`. VoiceOver vẫn
thuộc G4C.

## Quyết định

Day 42 hoàn tất mục tiêu **tìm và truy vết defect**. Day 43 được mở để sửa duy
nhất `RC-D42-001`, chạy lại toàn bộ các lớp bị ảnh hưởng và chỉ chốt G5B khi
P0=0, P1=0.
