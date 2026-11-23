import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Read-only check of operator-lane TalkBack evidence. The old summarize/review scripts
// assume the automatic lane's files, so this reads operator-stage-k.json, case-terminal.json
// and batch-terminal.json instead. Usage: node check-operator-lane.mjs [--write <out.json>]
const ROOT = path.resolve(import.meta.dirname, '../../..');
const DAY = 'output-evidence/ui-v033-v034-runtime/day-122';
const CASES = [
  {journey: 'TB-NOTIFICATIONS', run: 'closure-e3-20261120-op5', stages: 6},
  {journey: 'TB-AUTH', run: 'closure-e3-20261120-op5', stages: 5},
  {journey: 'TB-RESCUE', run: 'closure-e3-20261120-op6', stages: 7},
  {journey: 'TB-ADOPTION-CHAT', run: 'closure-e3-20261120-op7', stages: 7},
  {journey: 'TB-VET', run: 'closure-e3-20261120-op12', stages: 7},
  {journey: 'TB-HEALTH', run: 'closure-e3-20261120-op19', stages: 6},
];
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

export function checkCase({journey, run, stages}, base = path.join(ROOT, DAY)) {
  const dir = path.join(base, run, journey);
  const terminal = json(path.join(dir, 'case-terminal.json'));
  assert.equal(terminal.cleanup, 'PASS', `${journey}: cleanup`);
  assert.deepEqual(terminal.errors, [], `${journey}: errors`);
  for (const flag of ['collectorClosed', 'videoClosed', 'nativeContactsVerified']) assert.equal(terminal[flag], true, `${journey}: ${flag}`);
  const batch = json(path.join(base, run, 'batch-terminal.json'));
  assert.equal(batch.node_exit, 0, `${run}: node exit`);
  assert.equal(batch.cleanup.settings_restored, true, `${run}: settings`);
  assert.equal(batch.cleanup.original_avd_unchanged, true, `${run}: avd`);
  assert.equal(batch.cleanup.original_gate_unchanged, true, `${run}: gate`);
  assert.equal(batch.cleanup.owned_stop.decision, 'PASS', `${run}: owned stop`);
  const rows = [];
  for (let k = 1; k <= stages; k++) {
    const file = path.join(dir, `operator-stage-${k}.json`);
    const s = json(file);
    const e = s.evidence;
    assert.equal(s.ok, true, `${journey} stage ${k}: ok`);
    assert.deepEqual(s.reasons, [], `${journey} stage ${k}: reasons`);
    if (e.activations_required > 0) {
      assert(e.engine_taps >= e.activations_required, `${journey} stage ${k}: engine taps`);
      assert(e.touch_contacts >= 2 * e.activations_required, `${journey} stage ${k}: kernel touches`);
      assert(e.focus_events >= 1 || e.focus_waiver, `${journey} stage ${k}: focus`);
    }
    rows.push({sequence: k, stage: s.stage, activations_required: e.activations_required, engine_taps: e.engine_taps, touch_contacts: e.touch_contacts, focus_events: e.focus_events, focus_waiver: e.focus_waiver});
  }
  assert(!fs.existsSync(path.join(dir, `operator-stage-${stages + 1}.json`)), `${journey}: unexpected extra stage`);
  return {journey, run, stages: rows, cleanup: terminal.cleanup, stage_file_sha256: Object.fromEntries(rows.map(r => [`operator-stage-${r.sequence}.json`, sha(path.join(dir, `operator-stage-${r.sequence}.json`))]))};
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const results = CASES.map(c => checkCase(c));
  const total = results.reduce((n, r) => n + r.stages.length, 0);
  const out = {decision: 'MACHINE_ORACLES_MET', cases: results.length, stages: total, results};
  const at = process.argv.indexOf('--write');
  if (at > 0) fs.writeFileSync(path.resolve(process.argv[at + 1]), JSON.stringify(out, null, 2) + '\n', {flag: 'wx'});
  console.log(JSON.stringify({decision: out.decision, cases: out.cases, stages: out.stages}));
}
