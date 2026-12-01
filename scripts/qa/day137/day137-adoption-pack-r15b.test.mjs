import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAdoptionLocalPack, validateAdoptionLocalPack } from './validate-day137-adoptionlocal-r15b.mjs';
const sample = loadAdoptionLocalPack(process.cwd(), 'output-evidence/security/day137/d137-local-adoptionlocal-20261005-r15b');
test('real 150-case Adoption pack passes independent SQL/atomic-effect oracle', () => {
  const result = validateAdoptionLocalPack(sample); assert.equal(result.verdict, 'PASS_ADOPTIONLOCAL_SLICE', JSON.stringify(result.errors)); assert.equal(result.selected, 150); assert.equal(result.baseline, 25);
});
test('real positive pack rejects missing/source/hash/exit/cleanup and revoked setup', () => {
  for (const mutate of [s => s.results.cases.pop(), s => s.results.sourceFingerprint = 'stale', s => s.summary.apiExit = 1, s => s.cleanup.redisStopped = false, s => s.fixtureCleanup.remainingRows = 1, s => s.results.cases[0].responseRef.sha256 = 'wrong', s => s.results.cases.find(c => c.role === 'owner_adopter' && c.state === 'revoked').precondition.auth.index = []]) {
    const s = { ...sample, results: structuredClone(sample.results), summary: structuredClone(sample.summary), cleanup: structuredClone(sample.cleanup), fixtureCleanup: structuredClone(sample.fixtureCleanup) }; mutate(s); assert.equal(validateAdoptionLocalPack(s).verdict, 'PARTIAL');
  }
});
test('real positive pack rejects permission/ownership/privacy/outbox/idempotency mutations', () => {
  const mutations = [
    ['detail-baseline-shelter_A-response', raw => raw.responses[0].body.data.viewerPermissions.canRequest = true, 'EXACT_DETAIL_PERMISSION'],
    ['requests-baseline-owner_adopter-response', raw => raw.responses[0].body.data = [], 'EXACT_MY_REQUESTS_PRIVACY'],
    ['request-baseline-owner_adopter-sql', raw => raw.rowsAfter.outbox_events[0].payload.recipientUserId = 'foreign', 'EXACT_ONE_OUTBOX'],
    ['request-baseline-owner_adopter-sql', raw => raw.rowsAfter.adoption_chat_participants.pop(), 'EXACT_TWO_PARTICIPANTS'],
    ['decision-baseline-owner_adopter-sql', raw => raw.rowsAfter.adoption_decisions[0].adopter_user_id = 'foreign', 'ONE_CALLER_DECISION'],
    ['request-replay-owner_adopter-sql', raw => raw.rowsAfter.idempotency_records[0].key_hash = '0'.repeat(64), 'EXACT_IDEMPOTENCY_SCOPE_RESPONSE_TTL'],
    ['request-concurrent-owner_adopter-response', raw => raw.responses[1].body.data.note = 'Different response', 'REPLAY_OR_CONCURRENT_IDENTICAL'],
  ];
  for (const [name, mutate, expected] of mutations) {
    const s = { ...sample, loadReference: ref => { const raw = sample.loadReference(ref); if (ref.path.includes(name)) mutate(raw); return raw; } };
    const result = validateAdoptionLocalPack(s); assert.equal(result.verdict, 'PARTIAL'); assert(result.errors.some(e => e.endsWith(':' + expected)), JSON.stringify(result.errors));
  }
});
