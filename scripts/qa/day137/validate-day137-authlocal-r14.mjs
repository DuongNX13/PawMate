import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { isDeepStrictEqual as eq } from 'node:util';
import { buildAuthLocalPlan } from './day137-authlocal-plan-r14.mjs';
import { validateAuthLocalCase } from './day137-authlocal-oracle-r14.mjs';

export function loadAuthLocalPack(root, relative) {
  const dir = path.resolve(root, relative);
  assert(dir.startsWith(path.join(root, 'output-evidence/security/day137') + path.sep));
  const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
  const loadReference = ref => {
    const absolute = path.resolve(root, ref.path);
    assert(absolute.startsWith(dir + path.sep));
    const b = fs.readFileSync(absolute);
    assert.equal(b.length, ref.bytes);
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'), ref.sha256);
    return JSON.parse(b.toString('utf8'));
  };
  const pre = read('preflight-references.json');
  return { results: read('cross-role-results.json'), plan: loadReference(pre.plan), fixture: loadReference(pre.fixture), schema: fs.readFileSync(path.join(root, 'backend/prisma/schema.prisma'), 'utf8'), db4: read('db4-jest.json'), summary: read('db4-summary.json'), cleanup: read('cleanup.json'), fixtureCleanup: read('fixture-cleanup.json'), loadReference };
}

export function validateAuthLocalPack(s) {
  const errors = []; let assertions = 0;
  const check = (v, name) => { assertions++; if (!v) errors.push(name); };
  const { results: r, plan, fixture, db4, summary, cleanup, fixtureCleanup } = s;
  check(r.schemaVersion === 1 && r.runId === plan.runId && r.runId === fixture.runId && r.sourceFingerprint === plan.sourceFingerprint && r.sourceFingerprint === fixture.sourceFingerprint, 'PACK_IDENTITY');
  check(eq(plan.cases, buildAuthLocalPlan(fixture.values)), 'REBUILT_PLAN');
  check(r.cases.length === 75 && new Set(r.cases.map(c => c.id)).size === 75, 'DENOMINATOR');
  check(r.verdict === 'PASS_AUTHLOCAL_SLICE' && r.cloudCalls === 0 && r.requestCount === 380, 'VERDICT_REQUESTS');
  check(summary.runId === r.runId && summary.testExit === 0 && summary.apiExit === 0 && summary.verdict === 'PASS', 'NATIVE_EXITS');
  check(db4.success && db4.numPassedTests === 10 && db4.numPassedTestSuites === 4 && db4.numFailedTests === 0 && db4.numPendingTests === 0, 'DB4_NO_SKIP');
  check(Object.keys(cleanup).length === 6 && Object.values(cleanup).every(v => v === true), 'OWNED_CLEANUP');
  check(fixtureCleanup.runId === r.runId && fixtureCleanup.sourceFingerprint === r.sourceFingerprint && fixtureCleanup.fixtureOnlyDisposable && fixtureCleanup.cloudCalls === 0 && fixtureCleanup.remainingRows === 0 && fixtureCleanup.redisRemaining === 0 && Object.values(fixtureCleanup.sqlAfter).every(t => t.count === 0), 'FIXTURE_READBACK');
  for (const p of plan.cases) {
    const c = r.cases.find(c => c.id === p.id);
    if (!c) { errors.push('MISSING:' + p.id); continue; }
    check(c.verdict === 'PASS' && Date.parse(c.endedAt) >= Date.parse(c.startedAt) && !!c.reviewer && Array.isArray(c.command), 'CASE_OUTCOME:' + p.id);
    try {
      const raw = s.loadReference(c.responseRef), sql = s.loadReference(c.sqlRef), cache = s.loadReference(c.cacheRef);
      const proof = validateAuthLocalCase({ planned: p, actual: c, raw, sql, cache, fixture: fixture.values, runId: r.runId, sourceFingerprint: r.sourceFingerprint, producerHash: plan.producerHash, schema: s.schema });
      assertions += proof.assertions;
      errors.push(...proof.errors.map(e => p.id + ':' + e));
      if (raw.body?.accessTokenProof) for (const kind of ['accessTokenProof', 'refreshTokenProof']) {
        check(raw.body[kind].claims.iss === fixture.values.jwt.issuer && raw.body[kind].claims.aud === fixture.values.jwt.audience, p.id + ':BOTH_TOKEN_ISSUER_AUDIENCE');
      }
    } catch (e) { errors.push(p.id + ':REFERENCE:' + e.message); }
  }
  return { verdict: errors.length ? 'PARTIAL' : 'PASS_AUTHLOCAL_SLICE', errors, selected: 75, baseline: 30, assertions, providerEmailVerificationProven: false, fullDay137Acceptance: false };
}
