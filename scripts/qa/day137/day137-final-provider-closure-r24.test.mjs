import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateClosureConditions } from './close-day137-final-provider-r24.mjs';

function good() {
  const start = Date.parse('2026-10-05T11:00:00Z');
  const journal = [];
  const add = (operation, status = 200, cleanup = false) => journal.push({ ordinal: journal.length + 1, operation, status, cleanup, headersRedacted: true, startedAt: new Date(start + 1000).toISOString(), endedAt: new Date(start + 2000).toISOString() });
  for (let i = 0; i < 5; i++) { add('auth_generate_owned_no_email'); add('auth_verify_owned'); add('auth_owned_readback'); add('auth_verify_owned', 403); }
  for (let i = 0; i < 3; i++) add('bucket_read_only');
  for (let i = 0; i < 4; i++) add('owned_signed_ticket');
  add('owned_original_upload'); add('owned_download'); add('owned_derivative_upload'); add('owned_object_delete'); add('owned_download');
  for (let i = 0; i < 5; i++) { add('auth_owned_delete', 200, true); add('auth_owned_readback', 404, true); }
  add('owned_object_delete', 200, true); add('owned_objects_readback', 200, true); add('owned_objects_readback', 200, true);
  return { budget: { envelopeId: 'd137-final-provider-r24', startedAt: new Date(start).toISOString(), deadlineMs: start + 3600000, cloud: 45, runtime: 24, cleanup: 13, total: 69 }, journal,
    cleanup: { verdict: 'PASS_EXACT_OWNED_CLEANUP', cloudCalls: 45, auth: Array.from({ length: 5 }, (_, id) => ({ id, remaining: 0 })), objects: [{ remaining: 0 }, { remaining: 0 }] },
    runner: { apiExit: 0 }, native: { nativeCases: 15, verdict: 'PASS_FIFTEEN_NATIVE_CASE_ORACLES_ONLY' }, now: start + 10000 };
}
test('valid synthetic closure packet is accepted; not provider evidence', () => assert.equal(validateClosureConditions(good()).verdict, 'PASS_SCOPED_CLOSURE_CONDITIONS'));
for (const [name, mutate] of [
  ['late finalization', x => x.now = x.budget.deadlineMs],
  ['missing cloud event', x => x.journal.pop()],
  ['provider failure', x => x.journal[0].status = 500],
  ['clock reset', x => x.budget.deadlineMs++],
  ['cleanup missing Auth', x => x.cleanup.auth.pop()],
  ['cleanup remaining object', x => x.cleanup.objects[0].remaining = 1],
  ['uncaught provider transport', x => x.journal[0].error = 'timeout'],
  ['nonzero runner', x => x.runner.apiExit = 1],
]) test('rejects ' + name, () => { const x = good(); mutate(x); assert.throws(() => validateClosureConditions(x)); });

test('controlled counterfactual restores lost deadline guard: RED then GREEN', () => {
  const late = good(); late.now = late.budget.deadlineMs;
  // A wrong closer lacking the guard accepts late proof. The regression oracle
  // (must reject late closure) therefore fails on that controlled mutation.
  const counterfactual = x => validateClosureConditions({ ...x, now: x.budget.deadlineMs - 1 });
  assert.throws(() => assert.throws(() => counterfactual(late)));
  assert.throws(() => validateClosureConditions(late));
});
test('runner calls closure automatically after local cleanup; no manual gap', () => {
  const body = fs.readFileSync(new URL('./Invoke-Day137FinalProvider-r24.ps1', import.meta.url), 'utf8');
  const requireClosure = text => { assert(text.includes('close-day137-final-provider-r24.mjs')); assert(text.indexOf('close-day137-final-provider-r24.mjs') > text.lastIndexOf("Json (Join-Path $out 'cleanup.json')")); };
  const mutation = body.replace('close-day137-final-provider-r24.mjs', 'manual-closure-required');
  assert.throws(() => requireClosure(mutation)); requireClosure(body);
});
