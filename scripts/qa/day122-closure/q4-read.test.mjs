import assert from 'node:assert/strict';
import test from 'node:test';
import {readWithQ4, Q4ReadTimeout, observeThenClose} from './q4-read.mjs';

const read = "run-as com.pawmate.pawmate_mobile sh -c 'if test -f files/day122-passive/observation-3.json; then cat files/day122-passive/observation-3.json; else echo PENDING; fi'";
const closure = 'grep FINISHED /data/local/tmp/d122-closure-c5/screen.xml.events.jsonl || true';
const timeout = () => Object.assign(new Error('recorded transport signature'), {code: 'ETIMEDOUT'});

test('one ADB timeout still saves the app snapshot before capture closes', async () => {
  const steps = [], retries = [];
  let calls = 0;
  const snapshot = await observeThenClose({
    observe: () => readWithQ4(read, {
      enabled: process.env.D122_Q4_COUNTERFACTUAL !== '1',
      execute: () => { if (++calls === 1) throw timeout(); steps.push('snapshot'); return {selected: 'bap'}; },
      wait: async ms => steps.push(ms), record: item => retries.push(item),
    }),
    closeCaptures: async () => steps.push('captures finished'),
    release: async () => steps.push('release'),
    transportFallback: () => assert.fail('A transient timeout must not use Q5'),
  });
  assert.deepEqual(snapshot, {selected: 'bap'});
  assert.deepEqual(steps, [2000, 'snapshot', 'captures finished', 'release']);
  assert.equal(retries.length, 1);
});

test('three waits maximum; each failed collector read is retained', async () => {
  const attempts = [], delays = [];
  await assert.rejects(readWithQ4(closure, {execute: () => { throw timeout(); },
    wait: async ms => delays.push(ms), record: entry => attempts.push(entry)}), Q4ReadTimeout);
  assert.deepEqual(attempts.map(a => a.attempt), [1, 2, 3, 4]);
  assert.deepEqual(delays, [2000, 2000, 2000]);
});

test('mutation, oracle failure and collector failure cannot use Q5', async () => {
  await assert.rejects(readWithQ4('pm clear com.pawmate.pawmate_mobile', {}), /read-only/);
  const forbidden = () => assert.fail('Unexpected Q5 or release');
  await assert.rejects(observeThenClose({observe: () => {throw Error('wrong route');}, closeCaptures:forbidden,
    release:forbidden,transportFallback:forbidden}), /wrong route/);
  await assert.rejects(observeThenClose({observe: () => ({selected:'bap'}), closeCaptures: () => {throw timeout();},
    release:forbidden,transportFallback:forbidden}), /transport signature/);
});
