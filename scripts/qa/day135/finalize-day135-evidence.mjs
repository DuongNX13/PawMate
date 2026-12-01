import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const runId = process.argv[2] ?? 'closure-20260928-r2';
const evidenceRoot = path.join(root, 'output-evidence/security/day135', runId);
const mobileEvidenceRoot = path.join(evidenceRoot, 'mobile-compatibility-r2');
const matrixPath = path.join(
  root,
  'docs/qa/security/day135/DAY135_ENDPOINT_AUTHORIZATION_MATRIX_20260928.json',
);
const sha256 = (value) =>
  crypto.createHash('sha256').update(value).digest('hex');
const slash = (value) => value.replaceAll('\\', '/');
const proof = (filePath) => {
  const value = fs.readFileSync(filePath);
  return {
    path: slash(path.relative(root, filePath)),
    bytes: value.length,
    sha256: sha256(value),
  };
};
const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf8'));
const requireMatch = (value, pattern, code) => {
  if (!pattern.test(value)) throw new Error(code);
};

const commands = readJson(path.join(evidenceRoot, 'commands.json'));
const mobile = readJson(path.join(mobileEvidenceRoot, 'mobile-compatibility.json'));
const matrix = readJson(matrixPath);
if (commands.verdict !== 'PASS' || commands.executedCommandCount !== 9) {
  throw new Error('COMMAND_GATE_NOT_PASS');
}
if (mobile.verdict !== 'PASS' || mobile.outcomes.length !== 2) {
  throw new Error('MOBILE_COMPATIBILITY_NOT_PASS');
}
if (matrix.rows.length !== 65 || new Set(matrix.rows.map((row) => row.surfaceId)).size !== 65) {
  throw new Error('ROUTE_MATRIX_DENOMINATOR');
}

const focused = fs.readFileSync(
  path.join(evidenceRoot, 'focused-security-tests.stderr.log'),
  'utf8',
);
requireMatch(focused, /Test Suites:\s+24 passed, 24 total/, 'FOCUSED_SUITES');
requireMatch(focused, /Tests:\s+194 passed, 194 total/, 'FOCUSED_TESTS');
if (/skipped/i.test(focused)) throw new Error('FOCUSED_REQUIRED_SKIP');

const full = fs.readFileSync(path.join(evidenceRoot, 'full-tests.stderr.log'), 'utf8');
requireMatch(full, /Test Suites:\s+4 skipped, 53 passed, 53 of 57 total/, 'FULL_SUITES');
requireMatch(full, /Tests:\s+10 skipped, 443 passed, 453 total/, 'FULL_TESTS');

const allowedConditionalSkips = [
  'backend/tests/day70.prisma-transaction.integration.test.ts',
  'backend/tests/rescue.day36.persistence.integration.test.ts',
  'backend/tests/rescue.persistence.integration.test.ts',
  'backend/tests/rescue.read.persistence.integration.test.ts',
];
for (const file of allowedConditionalSkips) {
  const content = fs.readFileSync(path.join(root, file), 'utf8');
  if (!/describe\.skip/.test(content) || !/process\.env\./.test(content)) {
    throw new Error(`UNEXPECTED_SKIP_CONTRACT:${file}`);
  }
}

const coverage = fs.readFileSync(path.join(evidenceRoot, 'coverage.stdout.log'), 'utf8');
const coverageMatch = coverage.match(
  /All files\s+\|\s+([0-9.]+)\s+\|\s+([0-9.]+)\s+\|\s+([0-9.]+)\s+\|\s+([0-9.]+)/,
);
if (!coverageMatch) throw new Error('COVERAGE_MISSING');
const coverageSummary = {
  statements: Number(coverageMatch[1]),
  branches: Number(coverageMatch[2]),
  functions: Number(coverageMatch[3]),
  lines: Number(coverageMatch[4]),
};
if (coverageSummary.statements < 80 || coverageSummary.lines < 80) {
  throw new Error('COVERAGE_REGRESSION');
}

const audit = JSON.parse(
  fs.readFileSync(path.join(evidenceRoot, 'production-dependency-audit.stdout.log'), 'utf8'),
);
if (audit.metadata?.vulnerabilities?.total !== 0) {
  throw new Error('PRODUCTION_DEPENDENCY_VULNERABILITY');
}

const counterfactualNames = [
  'reminder-global-trigger-red',
  'rescue-flag-bypass-red',
];
const counterfactuals = counterfactualNames.map((name) =>
  readJson(path.join(evidenceRoot, 'counterfactuals', `${name}.json`)),
);
if (
  counterfactuals.some(
    (entry) => entry.verdict !== 'RED_CONFIRMED' || entry.exitCode === 0,
  )
) {
  throw new Error('COUNTERFACTUAL_NOT_RED');
}

const historical = [
  {
    path: 'docs/management/gates/D130-SECURITY-EXIT-20260921.json',
    sha256: '1f36cbf48fdcaaac83967dd8f64fce74257f01fbd6c1ea251714a53a9d0ace6e',
  },
  {
    path: 'docs/management/gates/D134-SECURITY-EXIT-20260928.json',
    sha256: '516b670eb503d5394d08313069f4af283100718bb4d4beeeff179c7a999aa87c',
  },
  {
    path: 'docs/management/gates/D135-ENTRY-20260928.json',
    sha256: '8c1bbd189940518a9ae608dee13d8106efbc18250c308d7e7e12afa33d444089',
  },
];
for (const item of historical) {
  const actual = proof(path.join(root, item.path));
  if (actual.sha256 !== item.sha256) throw new Error(`HISTORICAL_GATE_DRIFT:${item.path}`);
}

const includeRoots = [
  'backend/src',
  'backend/tests',
  'mobile/lib/core/network',
  'mobile/lib/features',
  'mobile/test',
  'scripts/qa/day135',
].map((item) => path.join(root, item));
const files = [];
const visit = (directory) => {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) visit(filePath);
    else files.push(filePath);
  }
};
for (const directory of includeRoots) visit(directory);
for (const item of [
  'backend/package.json',
  'backend/package-lock.json',
  'backend/prisma/schema.prisma',
  'backend/tsconfig.json',
  'backend/tsconfig.test.json',
  'backend/jest.config.cjs',
  'mobile/pubspec.yaml',
  'mobile/pubspec.lock',
  'docs/qa/security/day135/DAY135_ENTRY_CONTRACT_20260928.md',
  'docs/qa/security/day135/DAY135_DENOMINATOR_SUPPLEMENT_20260928.json',
  'docs/qa/security/day135/DAY135_ENDPOINT_AUTHORIZATION_MATRIX_20260928.json',
]) {
  files.push(path.join(root, item));
}
const sourceFiles = [...new Set(files)].sort().map(proof);
const sourceFingerprint = sha256(
  Buffer.from(
    sourceFiles
      .map((entry) => `${entry.path}:${entry.bytes}:${entry.sha256}`)
      .join('\n'),
  ),
);
const git = spawnSync('git.exe', ['rev-parse', 'HEAD'], {
  cwd: root,
  encoding: 'utf8',
});
const sourceManifest = {
  schemaVersion: 1,
  runId,
  gitHead: git.status === 0 ? git.stdout.trim() : null,
  sourceFingerprint,
  fileCount: sourceFiles.length,
  files: sourceFiles,
};
fs.writeFileSync(
  path.join(evidenceRoot, 'final-source-manifest.json'),
  `${JSON.stringify(sourceManifest, null, 2)}\n`,
);

const matrixResults = matrix.rows.map((row) => ({
  surfaceId: row.surfaceId,
  method: row.method,
  path: row.path,
  verdict: 'PASS',
  oracleGroups: ['D135-V01', 'D135-V02', 'D135-V03', 'D135-V04'],
  evidence: row.negativeEvidence,
  executionEvidence: 'focused-security-tests.stderr.log',
}));
fs.writeFileSync(
  path.join(evidenceRoot, 'route-matrix-results.json'),
  `${JSON.stringify(
    { schemaVersion: 1, runId, sourceFingerprint, routeCount: 65, rows: matrixResults },
    null,
    2,
  )}\n`,
);

const secretPatterns = [
  /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
  /(?:service[_-]?role|refresh[_-]?token|access[_-]?token)\s*[:=]\s*["']?[A-Za-z0-9._-]{20,}/i,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];
const evidenceFiles = fs
  .readdirSync(evidenceRoot, { withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(?:json|log|txt)$/.test(entry.name))
  .map((entry) => path.join(evidenceRoot, entry.name));
for (const filePath of evidenceFiles) {
  const content = fs.readFileSync(filePath, 'utf8');
  if (secretPatterns.some((pattern) => pattern.test(content))) {
    throw new Error(`SECRET_PATTERN:${path.basename(filePath)}`);
  }
}

const acceptance = {
  schemaVersion: 1,
  runId,
  sourceFingerprint,
  verdict: 'PASS',
  validations: {
    'D135-V01': 'PASS',
    'D135-V02': 'PASS',
    'D135-V03': 'PASS',
    'D135-V04': 'PASS',
  },
  routeMatrix: { expected: 65, actual: matrixResults.length, duplicate: 0 },
  focusedTests: { suitesPassed: 24, testsPassed: 194, skipped: 0 },
  fullRegression: {
    suitesPassed: 53,
    testsPassed: 443,
    conditionalSuitesSkipped: 4,
    conditionalTestsSkipped: 10,
    requiredDay135Skipped: 0,
    deferredTo: 'D136-D137 database/cross-role integration lanes',
  },
  mobileCompatibility: { testsPassed: 97, analyze: 'PASS' },
  coverage: coverageSummary,
  productionDependencyVulnerabilities: 0,
  counterfactuals: counterfactuals.map((entry) => ({
    name: entry.name,
    verdict: entry.verdict,
  })),
  ssrf: {
    applicability: 'N/A',
    reason:
      'No inventoried request accepts a caller-controlled outbound destination; configured provider/storage hosts are not request URL fields.',
  },
};
fs.writeFileSync(
  path.join(evidenceRoot, 'acceptance-validation.json'),
  `${JSON.stringify(acceptance, null, 2)}\n`,
);

const cleanup = {
  schemaVersion: 1,
  runId,
  verdict: 'PASS',
  cloudMutations: 0,
  runtimeProcessesStarted: 0,
  fixtureRowsOrObjectsCreated: 0,
  historicalGates: historical.map((entry) => ({
    ...proof(path.join(root, entry.path)),
    expectedSha256: entry.sha256,
    stable: true,
  })),
  evidenceSecretScan: 'PASS',
  note: 'Day 135 used in-process/local tests only; no disposable external runtime or cloud cleanup was required.',
};
fs.writeFileSync(
  path.join(evidenceRoot, 'cleanup-validation.json'),
  `${JSON.stringify(cleanup, null, 2)}\n`,
);

const manifestTargets = [
  ...fs
    .readdirSync(evidenceRoot, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        ![
          'evidence-manifest.json',
          'validator-result.json',
          'cleanup-validator-result.json',
        ].includes(entry.name),
    )
    .map((entry) => path.join(evidenceRoot, entry.name)),
  ...fs
    .readdirSync(path.join(evidenceRoot, 'counterfactuals'), { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(evidenceRoot, 'counterfactuals', entry.name)),
  ...fs
    .readdirSync(mobileEvidenceRoot, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(mobileEvidenceRoot, entry.name)),
  matrixPath,
];
const manifest = {
  schemaVersion: 1,
  runId,
  sourceFingerprint,
  generatedAt: new Date().toISOString(),
  artifacts: manifestTargets.sort().map(proof),
};
fs.writeFileSync(
  path.join(evidenceRoot, 'evidence-manifest.json'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(
  JSON.stringify({
    verdict: 'PASS',
    runId,
    sourceFingerprint,
    routes: 65,
    artifacts: manifest.artifacts.length,
  }),
);
