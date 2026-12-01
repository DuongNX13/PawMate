import assert from 'node:assert/strict';
import test from 'node:test';
import {judgeOperatorStage, stageInstruction, touchDownTimes, inWindow} from './talkback-operator.mjs';

const log = [
  'add device 1: /dev/input/event2',
  '[ 1000.100000] EV_ABS ABS_MT_TRACKING_ID 00000001',
  '[ 1000.200000] EV_ABS ABS_MT_TRACKING_ID ffffffff',
  '[ 1000.400000] EV_ABS ABS_MT_TRACKING_ID 00000002',
  '[ 1000.500000] EV_ABS ABS_MT_TRACKING_ID ffffffff',
].join('\n');
const met = {assertions_met: true};
const one = [{kind: 'activate', key: 'rescue-nearby-toggle'}];

test('only finger-down records count as touches', () => {
  assert.deepEqual(touchDownTimes(log), [1000100, 1000400]);
  assert.deepEqual(inWindow(touchDownTimes(log), 1000300, 1001000), [1000400]);
});

test('stage with activation passes with app outcome, tap, 2 contacts and focus', () => {
  const r = judgeOperatorStage({steps: one, observation: met, engineTaps: [{}], focusEvents: [{}], touchDowns: [1, 2]});
  assert.equal(r.ok, true);
});

test('missing collector focus fails unless a handover gap overlaps the stage', () => {
  const base = {steps: one, observation: met, engineTaps: [{}], touchDowns: [1, 2], focusEvents: []};
  assert.equal(judgeOperatorStage({...base, collectorGap: false}).ok, false);
  const waived = judgeOperatorStage({...base, collectorGap: true});
  assert.equal(waived.ok, true);
  assert.equal(waived.evidence.focus_waiver, 'COLLECTOR_HANDOVER_GAP');
});

test('keyboard shortcut instead of touch double tap fails', () => {
  const r = judgeOperatorStage({steps: one, observation: met, engineTaps: [{}], focusEvents: [{}], touchDowns: []});
  assert.equal(r.ok, false);
  assert.match(r.reasons.join(), /touch contact/);
});

test('observer not confirming the outcome always fails', () => {
  const r = judgeOperatorStage({steps: [], observation: {assertions_met: false}, engineTaps: [], focusEvents: [], touchDowns: []});
  assert.equal(r.ok, false);
});

test('first stage with no steps needs only the observer', () => {
  assert.equal(judgeOperatorStage({steps: [], observation: met, engineTaps: [], focusEvents: [], touchDowns: []}).ok, true);
});

test('instruction text names the stage and each step', () => {
  const text = stageInstruction({journey: 'TB-RESCUE', stage: 'home-expanded', sequence: 2, total: 7, screen: 'rescue home', steps: one});
  assert.match(text, /Stage 2\/7: home-expanded/);
  assert.match(text, /CHẠM ĐÚP/);
});
