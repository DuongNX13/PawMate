import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const gatePath = join(repository, 'docs/management/gates/D134-SECURITY-EXIT-20260928.json');
const fail = (code) => { throw new Error(code); };
const assert = (condition, code) => { if (!condition) fail(code); };
const bytes = (path) => readFileSync(path);
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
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
  const expected = new Set(['D134-V01', 'D134-V02', 'D134-V03', 'D134-V04']);
  assert(Array.isArray(oracles) && oracles.length === expected.size, 'ORACLE_COUNT');
  assert(new Set(oracles.map((item) => item.id)).size === expected.size, 'ORACLE_DUPLICATE');
  for (const oracle of oracles) {
    assert(expected.has(oracle.id), `ORACLE_UNKNOWN:${oracle.id}`);
    assert(oracle.verdict === 'PASS' && oracle.required_skipped === 0, `ORACLE_NOT_PASS:${oracle.id}`);
  }
};

const selfTest = () => {
  const valid = ['D134-V01', 'D134-V02', 'D134-V03', 'D134-V04']
    .map((id) => ({ id, verdict: 'PASS', required_skipped: 0 }));
  validateOracleSet(valid);
  const mutations = [
    valid.slice(0, 3),
    [...valid.slice(0, 3), valid[0]],
    valid.map((item, index) => ({ ...item, required_skipped: index === 0 ? 1 : 0 })),
  ];
  const rejected = mutations.map((items) => {
    try { validateOracleSet(items); return false; } catch { return true; }
  });
  assert(rejected.every(Boolean), 'NEGATIVE_ORACLE_FIXTURE_NOT_REJECTED');
  process.stdout.write(`${JSON.stringify({ verdict: 'PASS', positiveFixtures: 1, negativeFixturesRejected: rejected.length })}\n`);
};

if (process.argv.includes('--self-test')) {
  selfTest();
} else {
  const gate = json(gatePath);
  assert(gate.gate_id === 'D134-SECURITY-EXIT-20260928', 'GATE_ID');
  assert(gate.day === 134 && gate.decision === 'PASS' && gate.execution_status === 'COMPLETE', 'GATE_DECISION');
  assert(gate.runs?.local_final === 'd134-local-20260928-r3', 'LOCAL_RUN_ID');
  assert(gate.runs?.live_media === 'd132-d134-20260928-r1', 'MEDIA_RUN_ID');
  assert(gate.runs?.closure === 'closure-20260928-r3', 'CLOSURE_RUN_ID');
  for (const dependency of gate.dependencies) ref(dependency);
  for (const closure of Object.values(gate.closure)) ref(closure);
  validateOracleSet(gate.oracles);

  const acceptance = json(join(repository, gate.closure.acceptance_validation.path));
  const cleanup = json(join(repository, gate.closure.cleanup_provenance_validation.path));
  const secretScan = json(join(repository, gate.closure.secret_scan.path));
  assert(acceptance.verdict === 'PASS' && acceptance.requiredSkipped === 0, 'ACCEPTANCE_NOT_PASS');
  validateOracleSet(acceptance.cases.map((item) => ({ ...item, required_skipped: 0 })));
  assert(acceptance.requestBudget?.actual === 27 && acceptance.requestBudget.actual <= acceptance.requestBudget.maximum, 'REQUEST_BUDGET');
  assert(cleanup.verdict === 'PASS' && cleanup.sourceFingerprint === 'PASS', 'CLEANUP_NOT_PASS');
  assert(Object.values(cleanup.local ?? {}).every((value) => value === true), 'LOCAL_ENV_NOT_CLEAN');
  assert(cleanup.localState?.fixtureUsersRemaining === 0 && cleanup.localState?.redisKeysRemaining === 0 && cleanup.localState?.applicationRowsRemaining === 0, 'LOCAL_STATE_NOT_CLEAN');
  assert(cleanup.cloud?.objectsRemovedAndDenied === 7 && cleanup.cloud?.authUserRemovedAndDenied === true, 'CLOUD_NOT_CLEAN');
  assert(secretScan.verdict === 'PASS' && secretScan.matches?.length === 0, 'SECRET_SCAN_NOT_PASS');

  const manifest = json(join(repository, gate.closure.evidence_manifest.path));
  assert(manifest.runId === gate.runs.closure && manifest.files.length === gate.closure.evidence_manifest.files, 'MANIFEST_ID_OR_COUNT');
  assert(new Set(manifest.files.map((item) => item.path)).size === manifest.files.length, 'MANIFEST_DUPLICATE');
  for (const item of manifest.files) ref(item);

  assert(gate.execution?.required_skipped === 0, 'REQUIRED_SKIP_PRESENT');
  assert(gate.execution?.source_mismatches_after_run === 0 && gate.execution?.frozen_source_files === 28, 'SOURCE_FINGERPRINT');
  assert(gate.execution?.paid_provider_calls === 0 && gate.execution?.bucket_policy_config_mutations === 0, 'ENVELOPE_MUTATION');

  const roadmap = bytes(join(repository, 'docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md')).toString('utf8');
  const ledger = bytes(join(repository, 'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md')).toString('utf8');
  assert(roadmap.includes('**Trạng thái:** PASS ngày 2026-09-28; exit gate `docs/management/gates/D134-SECURITY-EXIT-20260928.json`.'), 'ROADMAP_D134_NOT_PASS');
  assert(roadmap.includes('**Trạng thái:** ELIGIBLE_FOR_ENTRY_CHECK_NOT_STARTED từ 2026-09-28; chưa mở hoặc thực thi.'), 'ROADMAP_D135_PREMATURE_OR_STALE');
  assert(ledger.includes('### D134-SECURITY-EXIT-20260928 — PASS — 2026-09-28'), 'LEDGER_CLOSURE_MISSING');

  const gateBytes = bytes(gatePath);
  const result = {
    verdict: 'PASS',
    gateId: gate.gate_id,
    gateBytes: statSync(gatePath).size,
    gateSha256: sha256(gateBytes),
    manifestFilesVerified: manifest.files.length,
    oraclesVerified: gate.oracles.length,
    next: 'D135_ELIGIBLE_FOR_ENTRY_CHECK_NOT_STARTED',
  };
  writeFileSync(
    join(repository, 'output-evidence/security/day134/closure-20260928-r3/exit-validation.json'),
    `${JSON.stringify(result, null, 2)}\n`,
  );
  process.stdout.write(`${JSON.stringify(result)}\n`);
}
