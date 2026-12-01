# Day 118 — Full Responsive main-screen families

Scope: đúng 17 families trong roadmap Day118; 360×800, 390×844, 430×932. Entry yêu cầu Day117 S0-STATES PASS và source/publication khớp trước mọi sửa đổi. Không thực hiện Day119/120 hoặc thay đổi Figma, nghiệp vụ, route, API, flags.

## Design/interaction contract

- Giữ nguyên shell Home / Vet / Health / Rescue / Profile, shield rescue.png, màu/style/asset anchor. Khóa byte navigation và icon; không blind scale hoặc tái thiết kế.
- Dùng constraint thực, wrap/scroll và các primitive/card/token hiện có. Không generate asset mới vì ảnh hiện có tái dùng đủ.
- Mỗi family có 3 viewport proofs trên production widget, khai báo API/map/clock doubles rõ ràng; PNG/golden không thay thế native TalkBack/GPS/live backend.
- States: default content; dynamic/long collection và scroll end; loading/empty/error/disabled/permission/offline dùng coverage StageF còn khớp source và affected retest nếu sửa. IME kiểm tra trực tiếp ở composer/search liên quan, safe area qua FlutterView insets.
- Primary CTA và nav không bị nội dung/IME che; map overlay giữ vùng map hữu ích. Pet/clinic imagery giữ focal point/crop đã duyệt.
- Screenshot là artifact kiểm tra gốc, không tự động coi update-goldens là visual approval. Tách baseline trước sửa, failure đầu tiên, counterfactual RED/GREEN, final comparison và self-check.

## Allowlist / rollback

Local mobile/lib layout của 17 owners và shared layout khi có lỗi được chứng minh; mobile/test responsive fixtures/oracles/goldens, scripts/qa/day118, docs/qa/day118, gate Day118, current ledger/roadmap. Snapshot giữ exact dirty preimages của mobile/lib và visual tests, source inventory, lockfile, historical pins. Giữ navigation, assets, backend, router, feature flags, SRS và lịch sử gate bất biến. Mọi thay đổi source phải liệt kê trong manifest; unexpected delta chặn closure.

## Proof / stop

51/51 default golden rows + declared risk checks; original-resolution self-check, targeted/analyze/full/coverage/build, provenance/cleanup. Không claim native/cross-platform/device acceptance (Day121–124). Lỗi mới ngoài scope, authority hoặc cùng failure sau một correction: giữ evidence, dừng nhánh, không tô PASS. Không tự sang Day119.
