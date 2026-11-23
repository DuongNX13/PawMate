import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {checkCase} from './check-operator-lane.mjs';

const CASE = {journey: 'TB-X', run: 'run-x', stages: 2};

function fixture(mutate = {}) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'oplane-'));
  const dir = path.join(base, CASE.run, CASE.journey);
  fs.mkdirSync(dir, {recursive: true});
  const write = (file, value) => fs.writeFileSync(path.join(dir, file), JSON.stringify(value));
  write('case-terminal.json', {cleanup: 'PASS', errors: [], collectorClosed: true, videoClosed: true, nativeContactsVerified: true, ...mutate.terminal});
  fs.writeFileSync(path.join(base, CASE.run, 'batch-terminal.json'), JSON.stringify({
    node_exit: 0,
    cleanup: {settings_restored: true, original_avd_unchanged: true, original_gate_unchanged: true, owned_stop: {decision: 'PASS'}},
  }));
  const stage = k => ({sequence: k, stage: `s${k}`, ok: true, reasons: [],
    evidence: {activations_required: k === 1 ? 0 : 1, engine_taps: k === 1 ? 0 : 1, touch_contacts: k === 1 ? 0 : 2, focus_events: k === 1 ? 0 : 1, focus_waiver: null}});
  for (let k = 1; k <= CASE.stages + (mutate.extraStage ? 1 : 0); k++) {
    const s = stage(k);
    write(`operator-stage-${k}.json`, k === 2 && mutate.stage2 ? mutate.stage2(s) : s);
  }
  return base;
}

test('accepts a complete operator-lane case', () => {
  assert.equal(checkCase(CASE, fixture()).stages.length, 2);
});

const rejects = {
  'stage not ok': {stage2: s => ({...s, ok: false})},
  'engine taps below activations': {stage2: s => ({...s, evidence: {...s.evidence, engine_taps: 0}})},
  'kernel touches below 2 per activation': {stage2: s => ({...s, evidence: {...s.evidence, touch_contacts: 1}})},
  'no focus and no waiver': {stage2: s => ({...s, evidence: {...s.evidence, focus_events: 0}})},
  'cleanup failed': {terminal: {cleanup: 'FAIL'}},
  'video not closed': {terminal: {videoClosed: false}},
  'unexpected extra stage': {extraStage: true},
};
for (const [name, mutate] of Object.entries(rejects)) {
  test(`rejects: ${name}`, () => assert.throws(() => checkCase(CASE, fixture(mutate))));
}
