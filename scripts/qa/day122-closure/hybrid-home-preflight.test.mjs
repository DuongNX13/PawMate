import assert from 'node:assert/strict';
import test from 'node:test';
import { requireFinalQueryWindow, requireHybridStartBudget, requirePinnedFile } from './hybrid-home-preflight.mjs';

const pin = {path: 'fixture.apk', bytes: 256, sha256: 'sha256-fixture'};
test('artifact matches path, hash and bytes, not just its name', () => {
  assert.doesNotThrow(() => requirePinnedFile(pin, () => ({...pin})));
  for (const mutation of [{sha256: 'mismatch'}, {bytes: 255}, {path: 'other.apk'}]) {
    assert.throws(() => requirePinnedFile(pin, () => ({...pin, ...mutation})), /drift/u);
  }
});

test('admission accounts separately for boot, setup, native capture and restore', () => {
  const nowMs = 1000000;
  const boot = requireHybridStartBudget({nowMs, deadlineMs: nowMs + 720000, stage: 'beforeBoot'});
  assert.equal(boot.neededMs, 610000);
  const setup = requireHybridStartBudget({nowMs, deadlineMs: nowMs + 480000, stage: 'beforeInstall'});
  assert.equal(setup.neededMs, 480000);
  assert.throws(() => requireHybridStartBudget({nowMs, deadlineMs: nowMs + 479999, stage: 'beforeInstall'}), /480000ms required/u);
  assert.throws(() => requireHybridStartBudget({nowMs, deadlineMs: nowMs + 609999, stage: 'beforeBoot'}), /610000ms required/u);
  assert.throws(() => requireHybridStartBudget({nowMs, stage: 'beforeBoot'}), /absolute run deadline/u);
});

const safe = {returned: 'MATCHED_RETURN_FOCUS', collector: 'FINISHED_CLEAN',
  recorder: 'CLOSED_WITH_VIDEO', remainingMs: 5000};
test('final query is permitted only after capture is complete and before expiry', () => {
  assert.doesNotThrow(() => requireFinalQueryWindow(safe));
  for (const [change, error] of [
    [{returned: 'MISSING'}, /returned focus/u],
    [{collector: 'READY'}, /final snapshot/u],
    [{collector: 'FINISHED_ERROR'}, /final snapshot/u],
    [{recorder: 'RUNNING'}, /video/u],
    [{remainingMs: 4999}, /observer time/u],
    [{remainingMs: 180001}, /observer time/u],
    [{remainingMs: '5000'}, /observer time/u],
  ]) assert.throws(() => requireFinalQueryWindow({...safe, ...change}), error);
});
