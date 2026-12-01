import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePermissionServiceTrace, validatePermissionServiceRecovery} from './permission-service-recovery-proof.mjs';

const pid = 2495;
const manual = {latitude:10.55, longitude:106.55};
const injected = {latitude:10.7769, longitude:106.7009};
const sequence = [
  ['PHASE', {request:1, phase:'checkingService'}],
  ['ERROR', {request:1, kind:'serviceDisabled'}],
  ['CONFIRMED', manual],
  ['PHASE', {request:1, phase:'checkingService'}],
  ['PHASE', {request:1, phase:'acquiringPosition'}],
  ['GPS', {request:1, acquisition_ms:4572, ...injected}],
  ['CONFIRMED', injected],
];
const makeLog = (entries, processId=pid) => entries.map(([type,data],i) =>
  `11-11 13:32:2${i}.123  ${processId}  ${processId} I flutter : D122_PERMISSION_${type} ${JSON.stringify(data)}`).join('\r\n');
const run = entries => validatePermissionServiceRecovery({log:makeLog(entries), pid, manual, injected});

test('valid fixture proves one manual and one distinct recovered GPS outcome', () => {
  const result = run(sequence);
  assert.deepEqual(result.manual_confirmed, manual);
  assert.deepEqual(result.recovery_confirmed, injected);
  assert.equal(result.gps.acquisition_ms, 4572);
});
test('PID matching ignores similarly named traces from other processes', () => {
  assert.equal(parsePermissionServiceTrace(makeLog(sequence, 2496), pid).length, 0);
  assert.throws(() => parsePermissionServiceTrace(makeLog(sequence), 0), /PID/);
});
test('wrong OFF reason, missing manual commit, and extra commit are rejected', () => {
  const wrongError = [...sequence];
  wrongError[1] = ['ERROR',{request:1, kind:'permissionDenied'}];
  assert.throws(() => run(wrongError), /serviceDisabled/);
  assert.throws(() => run(sequence.filter((_,i) => i !== 2)), /manual commit/);
  assert.throws(() => run([...sequence, sequence[6]]), /manual commit/);
});
test('recovery needs in-deadline GPS and a matching new Confirm, not the manual fixture', () => {
  for (const bad of [
    ['GPS',{request:1, acquisition_ms:8001, ...injected}],
    ['GPS',{request:1, acquisition_ms:4572, ...manual}],
    ['GPS',{request:1, acquisition_ms:4572, ...injected,latitude:'10.7769'}],
  ]) {
    assert.throws(() => run([...sequence.slice(0,5),bad,sequence[6]]));
  }
  assert.throws(() => run([...sequence.slice(0,6),['CONFIRMED',manual]]), /fixture mismatch/);
});
