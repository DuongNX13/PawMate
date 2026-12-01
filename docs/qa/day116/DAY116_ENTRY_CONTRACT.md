# Day 116 — Contextual State và Recovery TEST

Scope bất biến Stage F: execute ST-01..ST-24, UX-25..UX-28 và FO-P2-01..08 (36 reference rows), mở rộng state-application matrix theo owning surfaces thực sự. Entry phải khớp D115 PASS, publication18 pins, source689 fingerprint và SRS v1.2 trước mọi thay đổi.

Production writes cấm: không sửa mobile/lib, backend, assets, router, flags, lockfile, SRS hoặc gate lịch sử. Chỉ thêm/sửa test harness, test và evidence/tài liệu Day116. Giữ preimage các file có sẵn. Ledger/roadmap thay đổi chỉ theo trạng thái mới; giữ phiên bản D115 sealed trước thay đổi để kiểm chứng lịch sử.

Quality claim: trạng thái có owning route, trigger, recovery outcome và text/semantic indication không chỉ màu; retry không mất draft/key/data hoặc tạo loop; flag-off zero API/location. Fake network/location/permission/time được khai báo, production widget/router thật. Widget semantics và simulated IME không chứng minh TalkBack/system permission/iOS. Native responsive/cross-platform ở Stage G, không gộp vào PASS này.

SRS raw State_Coverage vẫn là basis. Mapping không phù hợp (form local không network, HealthHub bundled không map, preferences không collection) phải có source-based applicability disposition; không xóa mapping hoặc gọi adjacent test là proof. Một reference có nhiều owners: từng ứng dụng có status/evidence riêng, không lấy một screenshot làm tất cả owners PASS.

Outputs: execution matrix36 refs + owner applications, rendered screenshots/semantic checkpoints, defect ledger, acceptance/provenance validation, report/gate/checkpoint. PASS chỉ khi required applicability đã được resolve và mọi applicable obligation có fresh behavioral evidence, no dead CTA/data loss/recovery loop, states distinguishable without color only. Product defect → ghi FAIL và giữ nguyên production để Day117/deviation xử lý.

Envelope:0 model/image/API evaluation,0 cloud writes, không cài/nâng dependency; một correction dựa evidence cho mỗi lỗi harness, preserve first failure, stop nếu cùng lỗi tái diễn. Tests sử dụng Flutter/Node hiện có, không redesign driver. Self-check không independent review/release approval. Day117 chưa mở.
