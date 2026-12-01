import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const repo = resolve(import.meta.dirname, '..', '..', '..');
const run = 'd132-20260925-live-a5';
const liveRoot = join(repo, 'output-evidence', 'security', 'day-132', run);
const localRoot = join(repo, 'output-evidence', 'security', 'day-132', 'local-regression-20260925');
const gatePath = join(repo, 'docs', 'management', 'gates', 'D132-SECURITY-EXIT-20260925.json');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const requireProof = (valid, code) => { if (!valid) throw new Error(code); };

const checkRef = ref => {
  requireProof(ref?.path && Number.isSafeInteger(ref.bytes) && /^[a-f0-9]{64}$/.test(ref.sha256 ?? ''), 'REFERENCE_FORMAT');
  const path = resolve(repo, ref.path);
  requireProof(path.startsWith(`${repo}\\`) && existsSync(path), `REFERENCE_MISSING:${ref.path}`);
  const bytes = readFileSync(path);
  requireProof(bytes.length === ref.bytes && sha(bytes) === ref.sha256, `REFERENCE_DRIFT:${ref.path}`);
  return ref.path;
};

const gate = json(gatePath);
requireProof(gate.gate_id === 'D132-SECURITY-EXIT-20260925' && gate.day === 132 && gate.decision === 'PASS', 'GATE_ID_OR_DECISION');
const refs = [gate.dependency, gate.authorization, gate.integrity.historical_entry,
  gate.integrity.historical_checkpoint, gate.integrity.live_manifest,
  gate.integrity.backend_regression, gate.integrity.mobile_regression,
  gate.integrity.first_failure_retained, gate.report];
refs.forEach(checkRef);
requireProof(gate.authorization.synthetic_only === true && gate.authorization.existing_auth_users_and_objects_out_of_scope === true && gate.authorization.existing_bucket_or_policy_mutation === false, 'AUTHORIZATION_SCOPE');

const acceptance = json(join(liveRoot, 'acceptance-validation.json'));
const cleanup = json(join(liveRoot, 'cleanup-validation.json'));
const summary = json(join(liveRoot, 'acceptance-summary.json'));
const matrix = json(join(liveRoot, 'live-matrix.json'));
const cloud = json(join(liveRoot, 'cloud-cleanup.json'));
const local = json(join(liveRoot, 'environment-cleanup.json'));
const buckets = json(join(liveRoot, 'bucket-readback.json'));
const expectedIds = ['D132-V01', 'D132-V02', 'D132-V03', 'D132-V04'];
requireProof(acceptance.runId === run && cleanup.runId === run && summary.runId === run && matrix.runId === run && cloud.runId === run && local.runId === run, 'LIVE_RUN_MISMATCH');
requireProof(acceptance.verdict === 'PASS' && cleanup.verdict === 'PASS' && summary.verdict === 'PASS' && cloud.verdict === 'PASS' && acceptance.checkCount === 47 && acceptance.exposureWindowMs === 56579, 'LIVE_VALIDATION_MISMATCH');
requireProof(JSON.stringify(matrix.cases.map(c => c.id).sort()) === JSON.stringify(expectedIds) && matrix.cases.every(c => c.verdict === 'PASS' && c.checks.every(x => x.pass === true)) && matrix.cases.reduce((n, c) => n + c.checks.length, 0) === 47, 'LIVE_CASE_MISMATCH');
requireProof(cloud.objects.length === 7 && cloud.objects.every(o => o.removed === true && o.readbackDenied === true) && cloud.authUser?.removed === true && cloud.authUser.readbackDenied === true, 'CLOUD_CLEANUP_MISMATCH');
requireProof(local.runnerExit === 0 && ['portsReleased','redisStopped','postgresStopped','localDatabaseDeleted'].every(k => local.cleanup?.[k] === true), 'LOCAL_CLEANUP_MISMATCH');
requireProof(buckets.verdict === 'DAY132_STORAGE_PREFLIGHT_PASS_READ_ONLY' && buckets.checks.length === 3 && buckets.checks.every(c => c.exists && c.configurationMatches) && buckets.checks.find(c => c.name === 'adoption-chat-media-private')?.public === false, 'BUCKET_READBACK_MISMATCH');

const manifest = json(join(liveRoot, 'evidence-manifest.json'));
requireProof(manifest.runId === run && manifest.files.length === 26 && new Set(manifest.files.map(f => f.path)).size === 26, 'MANIFEST_COUNT_OR_DUPLICATE');
const listed = new Set(manifest.files.map(f => f.path));
for (const file of manifest.files) {
  requireProof(!file.path.includes('..') && !file.path.startsWith('/') && !file.path.includes('\\'), 'MANIFEST_PATH_UNSAFE');
  const bytes = readFileSync(join(liveRoot, file.path));
  requireProof(bytes.length === file.bytes && sha(bytes) === file.sha256, `MANIFEST_DRIFT:${file.path}`);
}
const actual = [];
const visit = folder => { for (const entry of readdirSync(folder, { withFileTypes: true })) {
  if (entry.name === 'evidence-manifest.json' || entry.name === 'postgres-data') continue;
  const path = join(folder, entry.name);
  if (entry.isDirectory()) visit(path);
  else if (entry.isFile()) actual.push(relative(liveRoot, path).replaceAll('\\', '/'));
} };
visit(liveRoot);
requireProof(actual.length === 26 && actual.every(path => listed.has(path)), 'MANIFEST_UNLISTED_FILE');

const backend = json(join(localRoot, 'backend-regression.json'));
const mobile = json(join(localRoot, 'mobile-regression.json'));
requireProof(backend.verdict === 'PASS' && backend.results.length === 8 && backend.results.every(r => r.exitCode === 0), 'BACKEND_REGRESSION');
requireProof(mobile.verdict === 'PASS' && mobile.pathAliasesPreExistingAndUnchanged === true && mobile.results.length === 2 && mobile.results.every(r => r.exitCode === 0), 'MOBILE_REGRESSION');
const coverageStdout = readFileSync(join(localRoot, 'coverage.stdout.log'), 'utf8');
const coverageStderr = readFileSync(join(localRoot, 'coverage.stderr.log'), 'utf8');
const adoptionStdout = readFileSync(join(localRoot, 'adoption-tests.stdout.log'), 'utf8');
const harnessStdout = readFileSync(join(localRoot, 'day132-harness-tests.stdout.log'), 'utf8');
const validatorStdout = readFileSync(join(localRoot, 'day132-validator-self-test.stdout.log'), 'utf8');
requireProof(/All files\s+\|\s+82\.71\s+\|\s+67\.07\s+\|\s+87\.93\s+\|\s+82\.76/.test(coverageStdout), 'COVERAGE_SUMMARY');
requireProof(/10 skipped, 410 passed, 420 total/.test(coverageStderr), 'BACKEND_TEST_COUNTS');
requireProof(/\+130: All tests passed!/.test(adoptionStdout), 'MOBILE_TEST_COUNTS');
requireProof(/tests 40[\s\S]*pass 40[\s\S]*fail 0/.test(harnessStdout), 'HARNESS_TEST_COUNTS');
requireProof(validatorStdout.includes('"positiveFixtures":3') && validatorStdout.includes('"rejectedNegativeFixtures":10'), 'VALIDATOR_TEST_COUNTS');

const result = {
  gateId: gate.gate_id,
  verdict: 'PASS',
  capturedAt: new Date().toISOString(),
  gateSha256: sha(readFileSync(gatePath)),
  referencedArtifactsVerified: refs.length,
  liveManifestFilesVerified: manifest.files.length,
  liveChecksPassed: 47,
  backendTestsPassed: 410,
  backendConditionalSkipsNotCounted: 10,
  mobileTestsPassed: 130,
  cleanup: 'PASS',
};
writeFileSync(join(localRoot, 'exit-validation.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
process.stdout.write(`${JSON.stringify(result)}\n`);
