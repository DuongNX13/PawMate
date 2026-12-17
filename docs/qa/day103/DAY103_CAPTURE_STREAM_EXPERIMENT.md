# Day103 — Capture readiness experiment: BLOCKED

Scope: local synthetic H264 fixtures only. No emulator, input, production edits, or new device budget.

Added `scripts/qa/day103/capture-stream.mjs` and its explicit test file; neither is imported by the device runner. Candidate persists and decodes the same incoming raw stream, intended to avoid inspecting an unfinished MKV.

Command: `node --test scripts/qa/day103/capture-stream.test.mjs`.

| Attempt | Static stream held open | Missing-frame timeout | Exit |
| --- | --- | --- | --- |
| Initial | FRAME_READY_TIMEOUT, ~3079ms | PASS | 1 |
| One correction: single decoder thread/low-delay; await teardown in failing test | FRAME_READY_TIMEOUT, ~3070ms | PASS | 1 |

The initial failing test removed its temporary directory before decoder teardown; the correction also fixed that test cleanup race. No asynchronous cleanup error in the second run. Readiness itself remains unresolved, so no regression-fix claim and no device integration.

Confirmed: this candidate does not satisfy readiness before EOF on a short static stream. Not confirmed: the exact FFmpeg buffering stage responsible. Do not call this an Android/TalkBack defect. Do not switch device input drivers to address it.

Stop: same readiness failure recurred after one correction. Next work requires an explicitly revised recorder approach with a bounded local-only diagnostic, not another emulator canary. Existing Day103 addendum BLOCKED and device cleanup uncertainty remain unchanged.

## Superseding continuation: finite-prefix decoder

User requested a changed approach and closure. Implemented finite-prefix decode from the same raw bytes being recorded. Raw capture remains open; only the preview subprocess receives EOF. Added separate Android screenrecord transport, isolated per-run collector jar, and runner ready.json check. Driver and production unchanged.

Local tests: original held-open fixture RED1, finite-prefix GREEN0. Device run `closure-20260909-1410-r3` started07:12:04Z with30min envelope. Initial native-launch setup completed3machine oracles, but preview decoder logged concealment errors; this is not accepted clean proof. Rejecting incomplete NALs then blocked native-off before actions because static display emits only one frame, without a following NAL boundary.

Added exact one-frame held-open fixture: RED1. Final implementation retains the last picture and requires clean decoder stderr; GREEN16tests. Replayed the actual failing device stream23533bytes offline: decoder_exit0, decoder_errors=false, source_ended=false, SHA256 `0443e411b5919a08a7d682de6ed058ccdd5f6b8d980e762da941d3f514512ea9`. This is offline replay, NOT live Android acceptance. No additional device-input retry after the repeated failure.

Raw H264 remux timestamps are nominal. Never use video duration as GPS/permission elapsed-time oracle; raw device/host event times are still required. Continuous native/Flutter ON/OFF comparison and final15 matrix remain unexecuted.

Cleanup: isolated collector removed, native fixture uninstalled, serial stopped, originalAVD/11protected hashes unchanged, no P:. Exact settings compare FAIL because boot snapshot captured touch_exploration0 before TalkBack finished binding; after is1. Do not retcon baseline. Added future boot preflight requiring3consistent samples of TalkBack bound/touch1 before capturing baseline; this new preflight is not yet device-proven.

Evidence root: `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/`. Local red/green: `capture-prefix-local/`; device failure and cleanup: `closure-20260909-1410-r3/native-off/result.json`, `tranche-cleanup.json`; final offline proof: `offline-replay/ready.json` under that run.
