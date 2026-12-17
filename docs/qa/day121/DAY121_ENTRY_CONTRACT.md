# Day 121 — Eight stress proofs / adaptive platform primitives

19/10/2026. User yêu cầu thực thi Day121; không mở Day122. Entry Day120 PASS, source824/fingerprint80366b9bba120370a5227b94338c61362b0582e2eb986db8af11f6b0b1772e87 và2732publicationpins đã verify trước sửa. Baseline588exactdirtypreimages ở day-121/run-20261019-r1.

## Intent / scope / proof

Giữ khả năng đọc và thao tác cho người dùng text2.0 trên điện thoại nhỏ, giữ nguyên anchor/IA/nav/shield/assets/tokens và logic nghiệp vụ. Reuse production widgets và PawMate adaptive primitives hiện có. Không tạo style/asset mới, không thay router/API/backend/flags/lockfile/SRS; không truy cập cloud hoặc browser. Production correction chỉ cho lỗi stress/adaptive tái hiện được, có RED/GREEN và preimage.

Tám family stress, mỗi family chạy Android và iOS widget target (16 variants, không nhân thành16families):

1. Onboarding320×568/text2/IME300: nhập draft, validation, scroll và Continue an toàn.
2. Pet Edit320×568/text2/IME300: validation, giữ draft và Update.
3. Vet Map320×568/text2: location denied rồi map unavailable/retry, fallback controls reachable, nav cố định.
4. Notification Center320×568/text2: ST24 empty và recovery action reachable.
5. Rescue expanded320×568/text2: đủ5ca/cuộn, collapse/expand, nav cố định.
6. Rescue selected320×568/text2: card dài, Details/Close reachable, giữ map/nav và context.
7. Shelter Chat360×800/text2/IME300: nhập draft, composer/Send, privacy dialog và hủy không mất draft.
8. My Adoption Requests320×568/text2:12dynamicrows/longstatus, empty/error/recovery.

Adaptive proofs bổ sung: project back button + Android handlePopRoute, iOS drag/swipe route return; Material/Cupertino dialog cancellation/value; action sheet cancellation/value; date/time picker cancellation/value; home indicator/insets, semantics labels/roles/order. Dùng native Flutter platform primitives, không coi chúng là Android system permission hoặc VoiceOver/TalkBack thật. Device scripts chỉ chuẩn bị bounded entry/preflight/collection, không chạy hoặc nghiệm thu device trong Day121.

## State / visual contract

Default/long/disabled/validation/success callback, empty, offline/error/retry, denied và selected states theo family phù hợp. Loading/state regression giữ coverageDay116, không nhân8family thành mọi tổ hợpstate. Typography/TextScaler2 giữ nguyên, không clamp nhỏ để lấy xanh. Không update historical goldens trừ delta production đã giải thích và inspect; mới tạo Android/iOS variant goldens kèm ảnh gốc, geometry/semantics và actual interaction oracle. API/map/time/media fixture phải gắn nhãn double.

## Completion / safety

8/8family,16/16variant stressgreen + adaptive interactiontests/goldens/device prep, fullregression/analyze/debugbuild/coverage; source/pins/cleanup validation riêng; original-resolution SELF_CHECK. Giữ firstfailures, counterfactualRED/GREEN; không dùng exit0 hoặc ảnh làm nativeproof. Nếu productdefect vượt scope thì ghi deviation trước sửa. Không kill process khác, không đổi global toolchain/settings/dependency hoặc reboot emulator. Chỉ mởDay122 khi Day121gatePASS và user yêu cầu.
