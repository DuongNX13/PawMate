import assert from 'node:assert/strict';
import test from 'node:test';
import {awaitLogStream, inspectProbeLog, markerMatches, probeFailure} from './pet-edit-log.mjs';

const run = 'closure-fixture';
const begin = '  100.000 1 1 I D122_PET_EDIT: BEGIN_' + run;
const end = '  102.000 1 1 I D122_PET_EDIT: END_' + run;
const at = {run, at: '1970-01-01T00:01:41Z'};
const log = (...inside) => [begin, ...inside, end].join('\n');
const interpret = process.env.D122_TEST_TAIL_ONLY === '1'
  ? (raw, id, packets) => inspectProbeLog(raw.split('\n').slice(-4000).join('\n'), id, packets)
  : inspectProbeLog;

test('dispatch waits for a device record, not just a live process or buffer header', async () => {
  let t = 0;
  const dispatchReady = process.env.D122_TEST_SKIP_READY === '1' ? async () => {} : awaitLogStream;
  await dispatchReady({read: () => t < 200 ? '--------- beginning of main\n' : begin,
    running: () => true, now: () => t, delay: async ms => {t += ms;}});
  assert.equal(t, 200);
});

test('empty and stopped streams fail closed; exact tag and run distinguish marker readbacks', async () => {
  let t = 0;
  await assert.rejects(awaitLogStream({read: () => '', running: () => true, timeoutMs: 250,
    now: () => t, delay: async ms => {t += ms;}}), /before marker dispatch/u);
  assert.equal(t, 250);
  await assert.rejects(awaitLogStream({read: () => begin, running: () => false}), /before marker dispatch/u);
  assert.deepEqual(markerMatches(log('  101.000 2 2 I flutter: ' + begin), 'BEGIN', run), [begin]);
  assert.deepEqual(markerMatches(log(), 'BEGIN', run + '-other'), []);
});

test('stream interval remains reconstructable after over 4000 intervening records', () => {
  const noisy = Array(4005).fill('  101.000 2 2 D ActivityManager: fixture');
  const value = interpret(log(...noisy), run, [at]);
  assert.equal(value.lines, 4007);
  assert.equal(value.critical.length, 0);
});

test('missing, duplicate, wrong tag, reversed, or out-of-interval evidence is rejected', () => {
  for (const text of [begin, end, log(begin), end + '\n' + begin, log().replace('D122_PET_EDIT', 'fake')]) {
    assert.throws(() => inspectProbeLog(text, run, [at]));
  }
  assert.throws(() => inspectProbeLog(log(), run, [{...at, run: 'wrong'}]), /outside/u);
  assert.throws(() => inspectProbeLog(log(), run, [{...at, at: '1970-01-01T00:01:43Z'}]), /outside/u);
});

test('separates assertion failure from fatal in another process and preserves teardown error', () => {
  const failure = 'The following TestFailure was thrown running a test';
  const value = inspectProbeLog(log('  101.000 2 2 I flutter: ' + failure,
    '  101.500 5 5 E OtherProcess: FATAL EXCEPTION: crash'), run, [at]);
  assert.equal(value.flutter_tests[0].pid, 2);
  assert.equal(value.critical[0].pid, 5);
  assert.deepEqual(probeFailure({driverOutput: failure + '\nExpected: visible',
    hostFailure: 'run-as: gone', exitCode: 1}), {
    primary: failure + ' | Expected: visible', secondary: 'run-as: gone',
  });
});
