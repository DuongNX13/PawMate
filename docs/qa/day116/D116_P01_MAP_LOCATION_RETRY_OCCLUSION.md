# D116-P01 — Rescue Map: banner Retry bị floating tools che vùng chạm

Status: **OPEN / PRODUCT_DEFECT**, severity **P2**, Day116 BLOCKED. Widget proof, không claim Android permission/GPS/live tiles. Scope320×568/text1.0/1.3/2.0; production source unchanged.

Review provenance: SELF_CHECK. Assigned independent reviewer `/root/day116_map_witness_review` had fresh context/same model, but failed for exhausted workspace credits before report. Independent confirmation unavailable; no signoff claimed. Raw source and31pins reverified after interruption, same fingerprint.

## Basis và reproduction

SRS v1.2 State_Coverage ST15, Phase2 row18: thiếu quyền vị trí; CTA bật quyền/chọn thủ công; minimum48×48, không overlap/che CTA. Day116 entry contract yêu cầu recovery outcome và không dead CTA. Đây không phải yêu cầu phải dùng fixture map thật hoặc GPS native trong lane widget.

1. Pump production RescueMapScreen/provider tại320×568, Be Vietnam Pro, text1/1.3/2.
2. Service double trả permissionDenied; API trả ba public cases, query không có latitude/longitude và sort recent.
3. Xác nhận banner/liveRegion hiện, public list vẫn có3 items.
4. Kiểm tra tâm `rescue-map-location-retry` thực sự hit-testable trước tap.

Expected: control banner Retry có vùng chạm48×48 không bị floating controls che; tap gọi request vị trí mới rồi refetch, giữ public list. Actual: finder hitTestable trả0 ở cả ba scale, nên journey dừng trước thao tác; không claim API retry/permission recovery outcome PASS.

## Raw evidence

| Scale | Banner Retry bounds | Occluding control |
|---|---|---|
|1.0|[252,147,300,195]|Current location [256,150,304,198], overlap44×45dp|
|1.3|[252,154.5,300,202.5]|Current location [256,150,304,198]|
|2.0|[252,192,300,240]|Layer control [256,210,304,258] covers Retry center|

Production `rescue_map_screen.dart`: fallback banner top136; floating current-location top150 and layers top210 are appended later in Stack; `_LocationFallbackBanner` contains the separate48×48 Retry icon. Source positions plus raw bounds/hit-testing support occlusion. The canvas double is a noninteractive ColoredBox underneath overlays; it does not add the covering controls.

- [Final test source](<D:/My Playground/PawMate/mobile/test/features/rescue/day116_map_location_recovery_test.dart>)
- [Failed execution JSON](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/map-location-r8-first-failure-capture.stdout.log>)
- [Normal-text screenshot](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/map-location-r8-first-failure-captures/D116-ST15-P205-text1-0.png>)
- [Large-text screenshot](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/map-location-r8-first-failure-captures/D116-ST15-P205-text2-0.png>)
- [Source fingerprint](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/product-defect-r8/source-final.json>)

Initial compile error from missing provider import preserved separately and classified TEST_DEFECT. Behavioral evidence consists of import-fixed3FAIL and diagnostic capture3FAIL; no product correction or GREEN yet. Diagnostic capture changed only recording, not oracle.

## Disconfirming evidence and limits

The current-location control invokes the same `retryLocation` handler and may provide an alternative touch path. Therefore this is **occluded duplicated control**, not proof all permission recovery is impossible. Provider state still returns public list. No claim about native TalkBack focus, Android dialog, hardware GPS or every viewport. Attext2 header/filter overlap is an additional observation, not a separately accepted defect here.

## Required next boundary

Day116 forbids production changes. Proposed **Day116-deviation — map-control occlusion** is NOT activated: allow only `mobile/lib/features/rescue/presentation/rescue_map_screen.dart`, direct test/capture and Day116 evidence/docs; keep navigation/shield/flags/router/API/assets/lock unchanged. Resolve duplicated overlapping controls (for example suppress the redundant floating location button while fallback banner is visible and separate remaining layer tool from banner). Do not silently broaden into whole-map redesign.

Required proof after authorization: retained current RED→actual control tap and location/APIcount2→coordinates/query/ready outcome GREEN at all3scales;48dp hit target and screenshots, affected/full suite, analyze; no layout drift in normal map state. Header concern needs its own measured oracle before correction. One evidence-based correction per harness failure class; product failure cannot be retried to obtain PASS. No Day117 until Day116 required gate is satisfied.
