import assert from 'node:assert/strict';
import test from 'node:test';
import { admitOperatorWindow, assertWithinOperatorWindow, operatorWindowMs } from './hybrid-home-operator-window.mjs';

const fixture = { now: 24000, deviceUptime: 98000, collectorEnd: 130000, recorderEnd: 137000,
  latestCaptureEnd: 150000, observerEnd: 180000, collectorReady: true, firstFrameDecoded: true, recorderActive: true };

test('first focus can arrive after the original 45-second cutoff and all steps share one deadline', () => {
  const window = admitOperatorWindow(fixture);
  if (process.env.D122_COUNTERFACTUAL_LEGACY_FIRST_CUTOFF === '1') window.end = window.start + 45000;
  assert.doesNotThrow(() => assertWithinOperatorWindow(window, fixture.now + 46000, 144000, 0));
  assert.doesNotThrow(() => assertWithinOperatorWindow(window, fixture.now + 72000, 170000, 144000));
  assert.throws(() => assertWithinOperatorWindow(window, fixture.now + operatorWindowMs, 173000, 170000), /expired/u);
});

test('no operator notification when either stream is not ready or cannot cover the advertised window', () => {
  for (const change of [{ collectorReady: false }, { firstFrameDecoded: false }, { recorderActive: false }]) {
    assert.throws(() => admitOperatorWindow({ ...fixture, ...change }), /must be ready/u);
  }
  const shorter = fixture.now + operatorWindowMs + 4999;
  for (const change of [{ collectorEnd: shorter }, { recorderEnd: shorter }]) {
    assert.throws(() => admitOperatorWindow({ ...fixture, ...change }), /overlapping capture/u);
  }
  assert.throws(() => admitOperatorWindow({ ...fixture, observerEnd: fixture.latestCaptureEnd + 24999 }), /final query/u);
});

test('reject pre-admission focus, a repeated checkpoint, and a read that completes too late', () => {
  const window = admitOperatorWindow(fixture);
  assert.throws(() => assertWithinOperatorWindow(window, fixture.now, fixture.deviceUptime, 0), /does not follow/u);
  assert.throws(() => assertWithinOperatorWindow(window, fixture.now + 5000, 103000, 103000), /does not follow/u);
  assert.throws(() => assertWithinOperatorWindow(window, window.end + 1, 180000, 103000), /expired/u);
});
