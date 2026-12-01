import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { expectedCaseIds, validateDay105 } from './Validate-Day105Acceptance.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pawmate-d105-validator-'));
const evidence = 'evidence.txt';
fs.writeFileSync(path.join(root, evidence), 'proof', 'utf8');
const proof = fs.readFileSync(path.join(root, evidence));
const artifact = {
  path: evidence,
  bytes: proof.length,
  sha256: crypto.createHash('sha256').update(proof).digest('hex'),
};
const good = () => ({
  schema: 'pawmate.day105.acceptance-manifest.v1',
  decision: 'PASS',
  counts: { total: 18, passed: 18 },
  production_source_delta: 0,
  device: { api: '35', crash_scan: 'PASS' },
  cleanup: { status: 'PASS' },
  data_scan: { status: 'PASS' },
  cases: expectedCaseIds.map((id) => ({ id, verdict: 'PASS', evidence: [evidence] })),
  artifacts: [artifact],
});

assert.equal(validateDay105(good(), root).verdict, 'PASS');
for (const mutate of [
  (value) => value.cases.pop(),
  (value) => { value.cases[1].id = value.cases[0].id; },
  (value) => { value.cases[4].verdict = 'FAIL'; },
  (value) => { value.cases[7].evidence = []; },
  (value) => { value.artifacts[0].sha256 = '0'.repeat(64); },
  (value) => { value.production_source_delta = 1; },
  (value) => { value.cleanup.status = 'FAIL'; },
]) {
  const value = good();
  mutate(value);
  assert.equal(validateDay105(value, root).verdict, 'FAIL');
}
fs.rmSync(root, { recursive: true, force: true });
console.log('DAY105_VALIDATOR_NEGATIVE_FIXTURES_PASS');
