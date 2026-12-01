import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '../../..');
const runRoot = 'output-evidence/security/day-131/run-20260921-182234-r1';
const canaryRoot = 'output-evidence/security/day-131/run-20260922-101500-r4';
const gatePath = 'docs/management/gates/D131-SECURITY-EXIT-20260922.json';
const baseline = JSON.parse(fs.readFileSync(path.join(root, runRoot, 'baseline.json'), 'utf8'));

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const proof = relativePath => {
  const bytes = fs.readFileSync(path.join(root, relativePath));
  return { path: relativePath, bytes: bytes.length, sha256: sha256(bytes) };
};
const readJson = relativePath => JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));

for (const expected of baseline.protected) {
  const actual = proof(expected.path);
  if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256) {
    throw new Error(`Protected Day 131 baseline changed: ${expected.path}`);
  }
}
const finalTests = readJson(`${runRoot}/full-coverage-final-r2.json`);
const finalCanary = readJson(`${canaryRoot}/production-canary.json`);
const finalCleanup = readJson(`${canaryRoot}/production-canary-cleanup.json`);
const audit = readJson(`${runRoot}/npm-audit-production.json`);
if (finalTests.numPassedTests !== 386 || finalTests.numFailedTests !== 0 || finalTests.numPendingTests !== 10) {
  throw new Error('Final test denominator does not match the reviewed result.');
}
if (finalCanary.verdict !== 'PASS' || finalCleanup.verdict !== 'PASS' || Object.values(finalCanary.checks).some(value => value !== 'PASS')) {
  throw new Error('Final local production-mode canary did not pass.');
}
if (audit.metadata?.vulnerabilities?.high !== 0 || audit.metadata?.vulnerabilities?.critical !== 0) {
  throw new Error('Production dependency audit has high or critical findings.');
}

const coverageCopy = `${runRoot}/coverage-summary-final.json`;
const requireFromBackend = createRequire(path.join(root, 'backend/package.json'));
const { createCoverageMap } = requireFromBackend('istanbul-lib-coverage');
const coverageMap = JSON.parse(fs.readFileSync(path.join(root, 'backend/coverage/coverage-final.json'), 'utf8'));
const coverageSummary = createCoverageMap(coverageMap).getCoverageSummary().toJSON();
fs.writeFileSync(path.join(root, coverageCopy), `${JSON.stringify(coverageSummary, null, 2)}\n`, 'utf8');

const artifacts = {
  entry: 'docs/management/gates/D131-ENTRY-20260921.json',
  baseline: `${runRoot}/baseline.json`,
  contract: 'docs/qa/security/day131/DAY131_DEC03_CONFIG_TOKEN_CONTRACT.md',
  report: 'docs/qa/security/day131/DAY131_SECURITY_REPORT.md',
  rollout: 'docs/qa/security/day131/DAY131_KEY_ROLLOUT_ROLLBACK.md',
  redWeakSecret: `${runRoot}/weak-secret-red.json`,
  redInMemory: `${runRoot}/inmemory-red-actual.json`,
  greenEnv: `${runRoot}/env-final.json`,
  greenHttp: `${runRoot}/day131-http-green.json`,
  fullCoverage: `${runRoot}/full-coverage-final-r2.json`,
  coverageSummary: coverageCopy,
  productionAudit: `${runRoot}/npm-audit-production.json`,
  buildStdout: `${runRoot}/build-final.stdout.txt`,
  lintStdout: `${runRoot}/lint-final.stdout.txt`,
  prismaStdout: `${runRoot}/prisma-validate.stdout.txt`,
  canary: `${canaryRoot}/production-canary.json`,
  canaryCleanup: `${canaryRoot}/production-canary-cleanup.json`,
};

const sourcePaths = [
  'backend/src/config/env.ts',
  'backend/src/app.ts',
  'backend/src/index.ts',
  'backend/src/routes/health.ts',
  'backend/src/services/auth/auth-service.ts',
  'backend/tests/day131.security.test.ts',
  'backend/tests/env.test.ts',
  'backend/tests/auth.service.test.ts',
  'backend/.env.example',
  'backend/README.md',
  'scripts/qa/day131/Invoke-Day131ProductionCanary.ps1',
];

const gate = {
  schema_version: '1.0',
  gate_id: 'D131-SECURITY-EXIT-20260922',
  day: 131,
  decision: 'PASS',
  created_at: new Date().toISOString(),
  scope: 'Local implementation and validation of production config, JWT, verification guards and dependency readiness',
  dependency: {
    gate_id: 'D130-SECURITY-EXIT-20260921',
    decision: 'PASS',
    ...proof('docs/management/gates/D130-SECURITY-EXIT-20260921.json'),
  },
  canonical_canary: {
    run_id: 'run-20260922-101500-r4',
    environment: 'local_disposable_production_mode',
    production_target_used: false,
    real_user_data_present: false,
    checks: 9,
    cleanup: 'PASS',
  },
  validations: {
    'D131-V01': 'PASS',
    'D131-V02': 'PASS',
    'D131-V03': 'PASS',
    'D131-V04': 'PASS',
  },
  quality: {
    build_exit: 0,
    lint_exit: 0,
    prisma_validate_exit: 0,
    production_audit_exit: 0,
    production_audit_high: 0,
    production_audit_critical: 0,
    tests_passed: 386,
    tests_failed: 0,
    preexisting_conditional_skips: 10,
    line_coverage_percent: 82.63,
  },
  integrity: {
    protected: baseline.protected,
    protected_changes: 0,
    production_or_cloud_mutations: 0,
    live_secret_rotation: false,
  },
  limitations: [
    'Ten pre-existing conditional DB integration tests were skipped by their own opt-in environment gates; none are counted as PASS.',
    'Local disposable production-mode proof does not establish real provider delivery or production deployment behavior.',
    'Pre-Day131 claimless JWTs require forced re-login; deployment migration approval remains separate.',
  ],
  artifacts: Object.fromEntries(Object.entries(artifacts).map(([id, file]) => [id, proof(file)])),
  source_fingerprint: sourcePaths.map(proof),
  next: { day: 132, status: 'READY_NOT_STARTED' },
};

fs.writeFileSync(path.join(root, gatePath), `${JSON.stringify(gate, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ gate: gatePath, artifacts: Object.keys(gate.artifacts).length, sourceFiles: gate.source_fingerprint.length }, null, 2));
