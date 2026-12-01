import test from 'node:test';
import assert from 'node:assert/strict';
import { ids, requiredCheckIds, validateDay106, classifyCapture } from './Day106Evidence.mjs';

const live = () => ({ bytes: 8, sha256: 'fixture-sha' });
const valid = () => ({ schema: 'pawmate.day106.acceptance.v1', decision: 'PASS', branch: 'NO_PRODUCT_CHANGE_RECONCILIATION',
  product_source_delta: 0, open_p0_p1: 0, cleanup: { status: 'PASS' }, device: { api: '35' }, summary: { total: 10, passed: 10 },
  cases: ids.map((id) => ({ id, verdict: 'PASS', expected: 'oracle', actual: 'fresh result', reviewer: 'fixture', evidence: ['evidence.log'] })),
  checks: requiredCheckIds.map((id) => ({ id, verdict: 'PASS' })), artifacts: [{ path: 'evidence.log', bytes: 8, sha256: 'fixture-sha' }] });

test('valid positive fixture passes', () => assert.equal(validateDay106(valid(), live).status, 'PASS'));
for (const [name, mutate] of [
  ['missing case', (m) => m.cases.pop()],
  ['duplicate case', (m) => { m.cases[1].id = m.cases[0].id; }],
  ['not-run case', (m) => { m.cases[0].verdict = 'NOT_RUN'; }],
  ['missing oracle', (m) => { m.cases[0].actual = ''; }],
  ['unbound evidence', (m) => { m.cases[0].evidence = ['other.log']; }],
  ['wrong hash', (m) => { m.artifacts[0].sha256 = 'wrong'; }],
  ['product source delta', (m) => { m.product_source_delta = 1; }],
  ['open product defect', (m) => { m.open_p0_p1 = 1; }],
  ['missing cleanup', (m) => { m.cleanup.status = 'INCONCLUSIVE'; }],
  ['command nonzero', (m) => { m.checks[0].verdict = 'FAIL'; }],
  ['missing device journey check', (m) => { m.checks = m.checks.filter((c) => c.id !== 'android-journey'); }],
  ['duplicate check', (m) => { m.checks.push(m.checks[0]); }],
]) test(`reject ${name}`, () => { const m = valid(); mutate(m); assert.equal(validateDay106(m, live).status, 'FAIL'); });
test('post-teardown launcher screenshot cannot be visual UI proof', () => {
  assert.equal(classifyCapture('<node package="com.google.android.apps.nexuslauncher"/>').classification, 'DIAGNOSTIC_NOT_UI_PROOF');
});
test('expected app capture classified independently', () => {
  assert.equal(classifyCapture('<node package="com.pawmate.pawmate_mobile"/>').classification, 'EXPECTED_APP_WINDOW');
});
