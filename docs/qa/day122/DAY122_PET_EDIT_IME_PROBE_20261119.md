# Day 122 — Pet Edit IME probe, 2026-11-19

**Verdict: TEST_DEFECT at log admission; no new visual or TalkBack credit.** Run `closure-20261119-pet-edit-ime-probe` was designed to capture the first native IME frame before scrolling or asserting, then compare two alignment strategies and an ordinary drag. The device driver never dispatched the Flutter test.

- The QA APK was built and installed on the API 35 offline clone. The runner verified the installed APK before writing its dispatch intent. APK: 174,255,413 bytes, SHA-256 `ce2baafeee90c4c64631eb8b2d5230a7271cca87a0401c1f46aaa9baf2368fe1`.
- The live `logcat` file contains 1,150,712 bytes with no run-specific `D122_PET_EDIT` marker. `log-admission-failure.json` records `Missing BEGIN in live logcat stream`. `dispatch.json` is intent, not launch evidence. There are no new stage screenshots or native IME results. The exact reason for the missing marker has not been isolated.
- Local parser counterfactual RED exit 1; GREEN 24/24 with the related metrics, lifecycle and pending guards. This verifies rejection of a truncated interval, not delivery of an Android log marker.
- The clone restored the initial size, density, font scale, accessibility, Wi-Fi and airplane settings. The cleanup receipt records serial and ports absent, and original AVD config unchanged. A fresh `adb devices -l` also returned no device.
- The historical C2 run still establishes the breed-value clipping and the failed geometry assertion after a test-controlled scroll; this probe adds no proof about the initial geometry on IME open. R86 is a separate TalkBack attempt: its sealed one-touch result remains `NO_CONTACT_OBSERVED`, with no TalkBack acceptance.

Next diagnostic: on an owned clone, prove marker delivery with an exact-tag device readback independent of the host stream, then compare that marker against the stream before allowing the IME driver to dispatch. Do not use a new capture to replace C2 history or to waive the visual oracle. Day 122 remains BLOCKED; Day 123 not started. The original gate SHA-256 remains `580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776`.
