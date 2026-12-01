import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..');
const gatePath = 'docs/management/gates/D131-SECURITY-EXIT-20260922.json';
const validationPath = 'output-evidence/security/day-131/D131-SECURITY-EXIT-20260922-validation.json';
const gate = JSON.parse(fs.readFileSync(path.join(root, gatePath), 'utf8'));
const errors = [];
const assert = (condition, message) => { if (!condition) errors.push(message); };
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const readJson = relativePath => JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));
const checkProof = (id, expected) => {
  if (!expected?.path) {
    errors.push(`missing_path:${id}`);
    return { id, verdict: 'FAIL' };
  }
  const fullPath = path.resolve(root, expected.path);
  if (!fullPath.startsWith(`${root}${path.sep}`) || !fs.existsSync(fullPath)) {
    errors.push(`missing_or_outside_workspace:${id}`);
    return { id, verdict: 'FAIL' };
  }
  const bytes = fs.readFileSync(fullPath);
  const actual = { bytes: bytes.length, sha256: sha256(bytes) };
  const pass = expected.bytes === actual.bytes && expected.sha256 === actual.sha256;
  if (!pass) errors.push(`hash_or_size_mismatch:${id}`);
  return { id, path: expected.path, verdict: pass ? 'PASS' : 'FAIL', actual };
};
const portReleased = port => new Promise(resolve => {
  const socket = net.createConnection({ host: '127.0.0.1', port });
  const finish = released => {
    socket.removeAllListeners();
    socket.destroy();
    resolve(released);
  };
  socket.setTimeout(750, () => finish(true));
  socket.once('connect', () => finish(false));
  socket.once('error', () => finish(true));
});

assert(gate.schema_version === '1.0' && gate.gate_id === 'D131-SECURITY-EXIT-20260922' && gate.day === 131, 'gate_identity');
assert(gate.decision === 'PASS', 'gate_decision');
assert(gate.dependency?.gate_id === 'D130-SECURITY-EXIT-20260921' && gate.dependency?.decision === 'PASS', 'dependency_decision');
assert(Object.keys(gate.validations ?? {}).length === 4 && ['D131-V01', 'D131-V02', 'D131-V03', 'D131-V04'].every(id => gate.validations[id] === 'PASS'), 'validation_denominator');
assert(gate.canonical_canary?.run_id === 'run-20260922-101500-r4' && gate.canonical_canary?.production_target_used === false && gate.canonical_canary?.real_user_data_present === false, 'canary_identity');
assert(gate.next?.day === 132 && gate.next?.status === 'READY_NOT_STARTED', 'next_day_status');
assert(gate.integrity?.protected_changes === 0 && gate.integrity?.production_or_cloud_mutations === 0 && gate.integrity?.live_secret_rotation === false, 'integrity_claim');

const dependency = checkProof('dependency', gate.dependency);
const artifactEntries = Object.entries(gate.artifacts ?? {});
assert(artifactEntries.length === 17, 'artifact_denominator');
const artifactResults = artifactEntries.map(([id, item]) => checkProof(id, item));
const sourceResults = (gate.source_fingerprint ?? []).map((item, index) => checkProof(`source_${index}`, item));
assert(sourceResults.length === 11, 'source_denominator');
const protectedResults = (gate.integrity?.protected ?? []).map((item, index) => checkProof(`protected_${index}`, item));
assert(protectedResults.length === 5, 'protected_denominator');

const entry = readJson('docs/management/gates/D131-ENTRY-20260921.json');
const contractProof = gate.artifacts?.contract;
assert(entry.decision === 'IN_PROGRESS' && entry.dependency?.sha256 === gate.dependency.sha256, 'entry_dependency');
assert(entry.decision_contract?.sha256 === contractProof?.sha256, 'locked_contract_hash');
assert(entry.baseline?.sha256 === gate.artifacts?.baseline?.sha256, 'baseline_hash');
const baseline = readJson(gate.artifacts.baseline.path);
assert(JSON.stringify(baseline.protected) === JSON.stringify(gate.integrity.protected), 'protected_baseline');

const tests = readJson(gate.artifacts.fullCoverage.path);
const skippedSuites = tests.testResults.filter(item => item.status === 'skipped').map(item => path.basename(item.name)).sort();
const expectedSkips = [
  'day70.prisma-transaction.integration.test.ts',
  'rescue.day36.persistence.integration.test.ts',
  'rescue.persistence.integration.test.ts',
  'rescue.read.persistence.integration.test.ts',
].sort();
assert(tests.numPassedTests === 386 && tests.numFailedTests === 0 && tests.numPendingTests === 10, 'full_tests');
assert(JSON.stringify(skippedSuites) === JSON.stringify(expectedSkips), 'skip_scope');
const redWeak = readJson(gate.artifacts.redWeakSecret.path);
const redStore = readJson(gate.artifacts.redInMemory.path);
assert(redWeak.numFailedTests === 1 && redStore.numFailedTests === 1, 'red_counterfactuals');
const envGreen = readJson(gate.artifacts.greenEnv.path);
const httpGreen = readJson(gate.artifacts.greenHttp.path);
assert(envGreen.numFailedTests === 0 && envGreen.numPassedTests === 17 && httpGreen.numFailedTests === 0 && httpGreen.numPassedTests === 11, 'focused_green');
const coverage = readJson(gate.artifacts.coverageSummary.path);
assert(coverage.lines?.pct >= 80 && coverage.lines?.pct === gate.quality.line_coverage_percent, 'line_coverage');

const audit = readJson(gate.artifacts.productionAudit.path);
assert(audit.metadata?.vulnerabilities?.high === 0 && audit.metadata?.vulnerabilities?.critical === 0, 'production_dependency_audit');
for (const key of ['buildStdout', 'lintStdout', 'prismaStdout']) {
  assert(fs.statSync(path.join(root, gate.artifacts[key].path)).size > 0, `missing_command_output:${key}`);
}
const canary = readJson(gate.artifacts.canary.path);
const cleanup = readJson(gate.artifacts.canaryCleanup.path);
assert(canary.verdict === 'PASS' && Object.keys(canary.checks ?? {}).length === 9 && Object.values(canary.checks ?? {}).every(value => value === 'PASS'), 'canary_checks');
assert(cleanup.verdict === 'PASS' && Object.values(cleanup.checks ?? {}).every(value => value === true), 'canary_cleanup');
assert(canary.productionTargetUsed === false && canary.realUserDataPresent === false, 'canary_environment');

const portResults = [];
for (const port of [31431, 55433, 56380]) portResults.push({ port, released: await portReleased(port) });
assert(portResults.every(item => item.released), 'run_ports_listening');

const validation = {
  gate: gatePath,
  validated_at: new Date().toISOString(),
  verdict: errors.length === 0 ? 'PASS' : 'FAIL',
  checks: {
    evidence_hashes: artifactResults.every(item => item.verdict === 'PASS'),
    source_fingerprint: sourceResults.every(item => item.verdict === 'PASS'),
    protected_unchanged: protectedResults.every(item => item.verdict === 'PASS'),
    day131_tests: !errors.some(item => ['full_tests', 'skip_scope', 'red_counterfactuals', 'focused_green', 'line_coverage'].includes(item)),
    production_audit: !errors.includes('production_dependency_audit'),
    disposable_canary: !errors.some(item => item.startsWith('canary_')),
    owned_ports_released: portResults.every(item => item.released),
  },
  artifacts: artifactResults,
  source: sourceResults,
  protected: protectedResults,
  ports: portResults,
  errors,
};
fs.writeFileSync(path.join(root, validationPath), `${JSON.stringify(validation, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ gate: gate.gate_id, verdict: validation.verdict, artifactCount: artifactResults.length, ports: portResults, errors }, null, 2));
if (validation.verdict !== 'PASS') process.exitCode = 1;
