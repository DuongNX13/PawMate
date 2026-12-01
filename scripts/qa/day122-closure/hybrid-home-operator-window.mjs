import assert from 'node:assert/strict';

export const operatorWindowMs = 75000;
const sampleReserveMs = 5000;
const finalQueryReserveMs = 5000;
const observerFinishReserveMs = 20000;

// All host inputs are monotonic readings or conservative deadlines inferred
// from the start of a command. Device uptime has a separate epoch.
export function admitOperatorWindow({ now, deviceUptime, collectorEnd, recorderEnd,
  latestCaptureEnd, observerEnd, firstFrameDecoded, collectorReady, recorderActive }) {
  assert([now, deviceUptime, collectorEnd, recorderEnd, latestCaptureEnd, observerEnd].every(Number.isFinite),
    'Valid host and device monotonic timings required');
  assert(firstFrameDecoded === true && collectorReady === true && recorderActive === true,
    'Both capture streams must be ready before calling the operator');
  const end = now + operatorWindowMs;
  assert(end + sampleReserveMs <= Math.min(collectorEnd, recorderEnd),
    'Insufficient overlapping capture time; do not call the operator');
  assert(latestCaptureEnd >= Math.max(collectorEnd, recorderEnd) &&
    latestCaptureEnd + observerFinishReserveMs + finalQueryReserveMs <= observerEnd,
    'Insufficient observer time for capture closure and final query');
  return { start: now, end, deviceUptime, windowMs: operatorWindowMs,
    collectorEnd, recorderEnd, latestCaptureEnd, observerEnd };
}

export function assertWithinOperatorWindow(window, now, deviceUptime, after) {
  assert(Number.isFinite(now) && now >= window.start && now < window.end,
    'Operator window expired');
  assert(Number.isFinite(deviceUptime) && deviceUptime > Math.max(window.deviceUptime, after),
    'Snapshot does not follow operator admission and previous checkpoint');
}
