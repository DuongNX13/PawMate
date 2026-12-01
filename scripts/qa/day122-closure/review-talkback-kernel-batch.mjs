import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, ref} from '../day113/reconcile.mjs';
import {remainingTalkBack} from './talkback-journey-runner.mjs';
import {selectedDeviceContacts} from './talkback-kernel-replay.mjs';

const run = process.argv[2];
assert(/^closure-e3-\d{8}-[a-z0-9]+$/.test(run ?? ''), 'Exact Day 122 E3/E4 run ID required');
const folder = path.join(ROOT, 'output-evidence/ui-v033-v034-runtime/day-122', run);
const f = name => path.join(folder, name);
const read = name => fs.readFileSync(f(name), 'utf8').replace(/^\uFEFF/, '');
const json = name => JSON.parse(read(name));
const jsonLines = name => read(name).trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
const close = json('batch-terminal.json');
assert(close.cleanup.settings_restored && close.cleanup.owned_stop.decision === 'PASS' &&
  close.cleanup.owned_stop.serial_absent && close.cleanup.original_gate_unchanged && close.cleanup.original_avd_unchanged,
'Require frozen writers, readback and owned-stop before deriving evidence');
const terminal = ref(f('batch-terminal.json'));
const cases = [];
for (const {journey, decision} of jsonLines('outcomes.jsonl')) {
  assert(remainingTalkBack.includes(journey) && !cases.some(row => row.journey === journey));
  const id = json(journey + '/case-plan.json');
  assert.equal(id.run, `${run}-${journey.toLowerCase()}`);
  assert.equal(id.journey, journey);
  const caseDecision = json(journey + '/case-terminal.json');
  assert.equal(caseDecision.cleanup, 'PASS');
  const files = ['kernel-input.stdout.log', 'kernel-input.stderr.log', 'kernel-input-owner.json', 'dispatched.jsonl'];
  const receipts = Object.fromEntries(files.filter(name => fs.existsSync(f(journey + '/' + name)))
    .map(name => [name, ref(f(journey + '/' + name))]));
  const evidence = {terminal: ref(f(journey + '/case-terminal.json')), ...receipts};
  let kernel = {verdict: 'MISSING_EVIDENCE'};
  if (files.every(name => receipts[name])) {
    try {
      const contacts = selectedDeviceContacts({stdout: read(journey + '/' + files[0]),
        stderr: read(journey + '/' + files[1]), owner: json(journey + '/' + files[2]),
        actions: jsonLines(journey + '/' + files[3]), serial: 'emulator-5556', node: '/dev/input/event2'});
      kernel = {verdict: 'TRANSITIONS_VERIFIED', ...contacts};
    } catch (error) {
      kernel = {verdict: 'NOT_VERIFIED', detail: error.message};
    }
  }
  for (const r of Object.values(evidence)) assert.deepEqual(ref(r.path), r, 'Raw evidence changed during review');
  cases.push({journey, raw_decision: decision, kernel, evidence});
}
assert.deepEqual(ref(terminal.path), terminal, 'Terminal changed during review');
const result = {run, scope: 'KERNEL_CONTACTS_ONLY_NOT_TALKBACK_ACCEPTANCE',
  raw_outcomes: ref(f('outcomes.jsonl')), terminal, cases};
fs.writeFileSync(f('kernel-replay-review.json'), JSON.stringify(result, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify(cases.map(({journey, kernel}) => ({journey, kernel}))));
