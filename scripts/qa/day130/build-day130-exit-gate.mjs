import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2] ?? 'run-20260921-145048-r9';
const runRoot = path.join(root, 'output-evidence/security/day-130', runId);
const gateRelativePath = 'docs/management/gates/D130-SECURITY-EXIT-20260921.json';
const gatePath = path.join(root, gateRelativePath);

const readJson = relativeOrAbsolute => JSON.parse(fs.readFileSync(
  path.isAbsolute(relativeOrAbsolute) ? relativeOrAbsolute : path.join(root, relativeOrAbsolute),
  'utf8',
));
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const fileProof = relativePath => {
  const absolutePath = path.join(root, relativePath);
  const bytes = fs.readFileSync(absolutePath);
  return { path: relativePath.replaceAll('\\', '/'), bytes: bytes.length, sha256: sha256(bytes) };
};
const requireCondition = (condition, message) => {
  if (!condition) throw new Error(message);
};

const acceptance = readJson(path.join(runRoot, 'acceptance-validation.json'));
const integrity = readJson(path.join(runRoot, 'integrity-cleanup-validation.json'));
const canary = readJson(path.join(runRoot, 'disposable-environment-canary.json'));
const cleanup = readJson(path.join(runRoot, 'disposable-environment-cleanup.json'));
const inventory = readJson(path.join(runRoot, 'surface-inventory.json'));
const controls = readJson(path.join(runRoot, 'surface-control-matrix.json'));
const cases = readJson(path.join(runRoot, 'day130-case-manifest-v1.json'));
const v02 = readJson(path.join(runRoot, 'v02-role-environment-validation.json'));
const d112 = fileProof('docs/management/gates/D112-EXIT-20260921.json');

requireCondition(acceptance.runId === runId, 'acceptance run ID mismatch');
requireCondition(acceptance.verdict === 'PASS', 'acceptance is not PASS');
requireCondition(Object.values(acceptance.validations ?? {}).length === 4, 'validation denominator is not four');
requireCondition(Object.values(acceptance.validations).every(value => value === 'PASS'), 'one or more D130 validations are not PASS');
requireCondition(acceptance.day131MayOpen === true, 'Day 131 readiness is false');
requireCondition(integrity.verdict === 'PASS' && integrity.protectedChanges?.length === 0, 'integrity is not PASS');
requireCondition(canary.verdict === 'PASS', 'disposable canary is not PASS');
requireCondition(cleanup.verdict === 'PASS' && cleanup.checks?.portsReleased === true, 'disposable cleanup is not PASS');
requireCondition(canary.proof?.productionTargetUsed === false, 'production target use is not explicitly false');
requireCondition(canary.proof?.envLocalTargetUsed === false, '.env.local use is not explicitly false');
requireCondition(canary.proof?.realUserDataPresent === false, 'real-user data absence is not proven');
requireCondition(v02.counterfactuals && Object.values(v02.counterfactuals).every(Boolean), 'V02 counterfactual rejection set is incomplete');
requireCondition(d112.sha256 === '5f5cc13aff68466627793641c0076202351047f34d2326d79e08ba8f43e5b05e', 'D112 gate hash drifted');

const artifactPaths = [
  `output-evidence/security/day-130/${runId}/acceptance-validation.json`,
  `output-evidence/security/day-130/${runId}/integrity-cleanup-validation.json`,
  `output-evidence/security/day-130/${runId}/disposable-environment-canary.json`,
  `output-evidence/security/day-130/${runId}/disposable-environment-cleanup.json`,
  `output-evidence/security/day-130/${runId}/evidence-manifest.json`,
  `output-evidence/security/day-130/${runId}/surface-inventory.json`,
  `output-evidence/security/day-130/${runId}/surface-control-matrix.json`,
  `output-evidence/security/day-130/${runId}/day130-case-manifest-v1.json`,
  'docs/qa/security/day130/DAY130_SECURITY_REPORT.md',
  'docs/qa/security/day130/DAY130_DECISION_RISK_REGISTER.md',
  'docs/qa/security/day130/DAY130_ROLE_ENVIRONMENT_TEST_CONTRACT.md',
  'docs/security/PawMate-threat-model.md',
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
];

const gate = {
  schema_version: '1.0',
  gate_id: 'D130-SECURITY-EXIT-20260921',
  day: 130,
  decision: 'PASS',
  closed_at: new Date().toISOString(),
  scope: 'Security surface inventory, threat model, control applicability, role/environment/test-data contract and risk/readiness decisions',
  dependency: { ...d112, gate_id: 'D112-EXIT-20260921', decision: 'PASS' },
  canonical_run: {
    run_id: runId,
    target_id: canary.proof.targetId,
    environment: canary.proof.environment,
    production_target_used: false,
    env_local_target_used: false,
    real_user_data_present: false,
  },
  inventory: {
    http_routes: inventory.totals.routes,
    prisma_models: inventory.totals.prismaModels,
    prisma_enums: inventory.totals.prismaEnums,
    bucket_purposes: inventory.config.bucketKeys.length,
    worker_trigger_surfaces: inventory.totals.jobs,
    integrations: inventory.totals.integrations,
    mobile_storage_file_paths: inventory.totals.mobileStorageFiles,
    owned_control_rows: controls.count,
    planned_cases: cases.counts,
  },
  validations: acceptance.validations,
  disposable_target: {
    api_health_status: canary.proof.api.healthStatus,
    postgres_tables: canary.proof.postgres.tables,
    postgis_version: canary.proof.postgres.postgis,
    initial_user_rows: canary.proof.postgres.initialUserRows,
    non_synthetic_rows: canary.proof.postgres.nonSyntheticRows,
    distinct_fixture_identities: v02.distinctFixtureIdentities,
    redis_initial_keys: canary.proof.redis.initialKeys,
    storage_bucket_count: canary.proof.storage.bucketCount,
    storage_files_after_canary_cleanup: canary.proof.storage.filesAfterCanaryCleanup,
    storage_scope: canary.proof.storage.kind,
    production_compatible_storage_policy_proven: canary.proof.storage.productionCompatiblePolicyProof,
    cleanup: cleanup.verdict,
    ports_released: cleanup.checks.portsReleased,
  },
  integrity: {
    protected_files_checked: integrity.protectedFilesChecked,
    protected_changes: integrity.protectedChanges.length,
    historical_gate_stable: integrity.historicalGateStable,
    runtime_or_cloud_mutations: integrity.runtimeOrCloudMutations,
  },
  decisions: {
    locked_for_d130: ['DEC-01', 'DEC-05', 'DEC-07'],
    future_fail_closed_deadlines: ['DEC-02', 'DEC-03', 'DEC-04', 'DEC-06'],
    release_blockers: ['Critical', 'High', 'P0', 'P1', 'missing mandatory proof'],
  },
  limitations: [
    'The six-bucket local fixture proves the D130 storage contract only; live Supabase policies and signed links remain for D132/D136.',
    'The Windows lane does not prove iOS behavior; the external iOS lane remains mandatory before D141.',
    'Day 130 is readiness and contract proof, not execution of the 416 future security cases.',
  ],
  artifacts: Object.fromEntries(artifactPaths.map(relativePath => {
    const key = path.basename(relativePath).replaceAll(/[^A-Za-z0-9]+/g, '_').replaceAll(/^_+|_+$/g, '').toLowerCase();
    return [key, fileProof(relativePath)];
  })),
  next: { day: 131, status: 'READY_NOT_STARTED' },
};

fs.writeFileSync(gatePath, `${JSON.stringify(gate, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ gate: gateRelativePath, decision: gate.decision, next: gate.next, artifacts: artifactPaths.length }, null, 2));
