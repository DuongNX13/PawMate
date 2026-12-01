import test from 'node:test';
import assert from 'node:assert/strict';
import { loadVetLocalPack, validateVetLocalPack } from './validate-day137-vetlocal-r13.mjs';
const sample = loadVetLocalPack(process.cwd(), 'output-evidence/security/day137/d137-local-vetlocal-20261005-r13b');
test('real 125-case final runtime pack passes independent oracle', () => {
  const result = validateVetLocalPack(sample);
  assert.equal(result.verdict, 'PASS_VETLOCAL_SLICE', JSON.stringify(result.errors));
  assert.equal(result.selected, 125); assert.equal(result.baseline, 40);
});
test('real positive pack rejects missing case/source/exit/cleanup/stale response and wrong Review average', () => {
  for (const mutate of [s => s.results.cases.pop(), s => s.results.sourceFingerprint = 'stale', s => s.summary.apiExit = 1, s => s.cleanup.redisStopped = false, s => s.fixtureCleanup.remainingRows = 1, s => s.results.cases[0].responseRef.sha256 = 'wrong']) {
    const s = { ...sample, results: structuredClone(sample.results), summary: structuredClone(sample.summary), cleanup: structuredClone(sample.cleanup), fixtureCleanup: structuredClone(sample.fixtureCleanup) };
    mutate(s); assert.equal(validateVetLocalPack(s).verdict, 'PARTIAL');
  }
  const s = { ...sample, loadReference: ref => { const raw = sample.loadReference(ref); if (ref.path.includes('list-baseline-anonymous-response')) raw.body.summary.averageRating = null; return raw; } };
  const result = validateVetLocalPack(s); assert.equal(result.verdict, 'PARTIAL'); assert(result.errors.some(e => e.endsWith(':REVIEW_SUMMARY')));
});
