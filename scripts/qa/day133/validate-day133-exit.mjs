import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const gatePath = join(
  repository,
  'docs/management/gates/D133-SECURITY-EXIT-20260928.json',
);
const fail = (code) => {
  throw new Error(code);
};
const assert = (condition, code) => {
  if (!condition) fail(code);
};
const bytes = (path) => readFileSync(path);
const sha256 = (value) =>
  createHash('sha256').update(value).digest('hex');
const json = (path) => JSON.parse(bytes(path).toString('utf8'));
const ref = (item) => {
  assert(item && typeof item.path === 'string', 'REFERENCE_PATH_MISSING');
  assert(Number.isSafeInteger(item.bytes) && item.bytes >= 0, `REFERENCE_BYTES_INVALID:${item.path}`);
  assert(/^[a-f0-9]{64}$/.test(item.sha256 ?? ''), `REFERENCE_HASH_INVALID:${item.path}`);
  const path = join(repository, item.path);
  const value = bytes(path);
  assert(value.length === item.bytes, `REFERENCE_BYTES_DRIFT:${item.path}`);
  assert(sha256(value) === item.sha256, `REFERENCE_HASH_DRIFT:${item.path}`);
  return path;
};

const validateOracleSet = (oracles) => {
  const expected = new Set([
    'D133-V01',
    'D133-V02',
    'D133-V03',
    'D133-V04',
    'MOBILE-RECOVERY',
    'RED-GREEN',
    'FULL-REGRESSION',
  ]);
  assert(Array.isArray(oracles) && oracles.length === expected.size, 'ORACLE_COUNT');
  assert(new Set(oracles.map((item) => item.id)).size === expected.size, 'ORACLE_DUPLICATE');
  for (const oracle of oracles) {
    assert(expected.has(oracle.id), `ORACLE_UNKNOWN:${oracle.id}`);
    assert(oracle.verdict === 'PASS' && oracle.required_skipped === 0, `ORACLE_NOT_PASS:${oracle.id}`);
  }
};

const selfTest = () => {
  validateOracleSet([
    'D133-V01', 'D133-V02', 'D133-V03', 'D133-V04',
    'MOBILE-RECOVERY', 'RED-GREEN', 'FULL-REGRESSION',
  ].map((id) => ({ id, verdict: 'PASS', required_skipped: 0 })));
  let missingRejected = false;
  try {
    validateOracleSet([
      'D133-V01', 'D133-V02', 'D133-V03', 'D133-V04',
      'MOBILE-RECOVERY', 'RED-GREEN',
    ].map((id) => ({ id, verdict: 'PASS', required_skipped: 0 })));
  } catch {
    missingRejected = true;
  }
  let skipRejected = false;
  try {
    validateOracleSet([
      'D133-V01', 'D133-V02', 'D133-V03', 'D133-V04',
      'MOBILE-RECOVERY', 'RED-GREEN', 'FULL-REGRESSION',
    ].map((id) => ({
      id,
      verdict: 'PASS',
      required_skipped: id === 'D133-V01' ? 1 : 0,
    })));
  } catch {
    skipRejected = true;
  }
  assert(missingRejected && skipRejected, 'NEGATIVE_ORACLE_FIXTURE_NOT_REJECTED');
  process.stdout.write(`${JSON.stringify({ verdict: 'PASS', positiveFixtures: 1, negativeFixturesRejected: 2 })}\n`);
};

if (process.argv.includes('--self-test')) {
  selfTest();
} else {
  const gate = json(gatePath);
  assert(gate.gate_id === 'D133-SECURITY-EXIT-20260928', 'GATE_ID');
  assert(gate.day === 133 && gate.decision === 'PASS' && gate.execution_status === 'COMPLETE', 'GATE_DECISION');
  assert(gate.run_id === 'd133-live-20260928-r2', 'RUN_ID');
  for (const dependency of gate.dependencies) ref(dependency);
  for (const contract of gate.contracts) ref(contract);
  for (const closure of Object.values(gate.closure)) ref(closure);
  validateOracleSet(gate.oracles);

  const acceptance = json(join(repository, gate.closure.acceptance_validation.path));
  const cleanup = json(join(repository, gate.closure.cleanup_provenance_validation.path));
  assert(acceptance.verdict === 'PASS' && acceptance.runId === gate.run_id, 'ACCEPTANCE_NOT_PASS');
  assert(cleanup.verdict === 'PASS' && cleanup.runId === gate.run_id, 'CLEANUP_NOT_PASS');
  assert(acceptance.backend?.requiredSkipped === 0 && acceptance.mobile?.requiredSkipped === 0, 'REQUIRED_SKIP_PRESENT');

  const manifest = json(join(repository, gate.closure.evidence_manifest.path));
  assert(manifest.runId === gate.run_id && manifest.files.length === gate.closure.evidence_manifest.files, 'MANIFEST_ID_OR_COUNT');
  assert(new Set(manifest.files.map((item) => item.path)).size === manifest.files.length, 'MANIFEST_DUPLICATE');
  for (const item of manifest.files) ref(item);

  ref(gate.regression.apk);
  assert(gate.regression.backend?.passed === 437 && gate.regression.backend?.failed === 0, 'BACKEND_REGRESSION');
  assert(gate.regression.mobile?.passed === 902 && gate.regression.mobile?.failed === 0, 'MOBILE_REGRESSION');
  assert(gate.regression.dependency_audit_high === 'PASS_0_VULNERABILITIES', 'AUDIT_NOT_PASS');

  const roadmap = bytes(join(repository, 'docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md')).toString('utf8');
  const ledger = bytes(join(repository, 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md')).toString('utf8');
  assert(roadmap.includes('**Trạng thái:** PASS ngày 2026-09-28; exit gate `docs/management/gates/D133-SECURITY-EXIT-20260928.json`.'), 'ROADMAP_D133_NOT_PASS');
  assert(roadmap.includes('**Trạng thái:** ELIGIBLE_FOR_ENTRY_CHECK_NOT_STARTED từ 2026-09-28; chưa mở hoặc thực thi.'), 'ROADMAP_D134_PREMATURE_OR_STALE');
  assert(ledger.includes('### D133-SECURITY-EXIT-20260928 — PASS — 2026-09-28'), 'LEDGER_CLOSURE_MISSING');

  const gateBytes = bytes(gatePath);
  process.stdout.write(`${JSON.stringify({
    verdict: 'PASS',
    gateId: gate.gate_id,
    gateBytes: statSync(gatePath).size,
    gateSha256: sha256(gateBytes),
    manifestFilesVerified: manifest.files.length,
    oraclesVerified: gate.oracles.length,
    next: 'D134_ELIGIBLE_FOR_ENTRY_CHECK_NOT_STARTED',
  })}\n`);
}
