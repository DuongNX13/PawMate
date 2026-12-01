import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const root = path.resolve(import.meta.dirname, '../../..');
const control = 'output-evidence/security/day137/d137-final-provider-controls-20261006-r24-authorized';
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ref = p => { const b = fs.readFileSync(path.join(root, p)); return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
const c = read(control + '/contract.json'), b = read(control + '/request-budget.json');
assert.equal(b.total, 0); assert.equal(b.deadlineMs, Date.parse(b.startedAt) + 3600000);
assert(Date.now() < b.deadlineMs - 600000); assert(!b.closedAt);
c.refs.forEach(r => assert.deepEqual(ref(r.path), r));
const fail = read(control + '/preflight-first-failure.json');
assert.equal(fail.failureClass, 'native_shell_inherited_handle_wait'); assert.equal(fail.correctionCyclesUsed, 1);
assert.equal(fail.pgCtlAlreadyExited, true); assert.equal(fail.serverReady, 'ready');
assert.equal(fail.budget.total, 0); assert.equal(fail.budget.deadlineMs, b.deadlineMs);
const runner = ref('scripts/qa/day137/Invoke-Day137FinalProvider-r24b.ps1');
const failure = ref(control + '/preflight-first-failure.json');
const archive = path.join(root, control, 'contract-before-native-correction.json');
fs.writeFileSync(archive, fs.readFileSync(path.join(root, control, 'contract.json')), { flag: 'wx' });
const updated = { ...c, refs: [...c.refs, runner, failure],
  harnessCorrection: { classification: 'TEST_DEFECT', failureClass: fail.failureClass, correctionCyclesUsed: 1,
    preProviderOnly: true, originalBudgetPreserved: true, firstFailure: failure, correctedRunner: runner } };
fs.writeFileSync(path.join(root, control, 'contract.json'), JSON.stringify(updated, null, 2) + '\n');
fs.writeFileSync(path.join(root, control, 'harness-correction-validation.json'), JSON.stringify({
  verdict: 'SINGLE_PRE_PROVIDER_NATIVE_WAIT_CORRECTION_BOUND',
  contractBefore: ref(control + '/contract-before-native-correction.json'),
  contractAfter: ref(control + '/contract.json'), runner, firstFailure: failure,
  originalStartedAt: b.startedAt, originalDeadlineMs: b.deadlineMs, totalCalls: 0,
  productSourceModified: false, correctionCyclesUsed: 1,
}, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ correction: fail.failureClass, clockReset: false, remoteCalls: 0 }));
