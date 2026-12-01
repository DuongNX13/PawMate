import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..', '..');
const outputDir = path.join(root, 'output-evidence', 'day70');
const manifestPath = path.join(outputDir, 'day70-evidence-manifest.json');
const validationPath = path.join(
  outputDir,
  'day70-evidence-manifest-validation.json',
);

const normalizePath = (value) => value.split(path.sep).join('/');
const relativeToRoot = (value) => normalizePath(path.relative(root, value));
const sha256 = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');
const walkFiles = (target) => {
  if (!fs.existsSync(target)) {
    return [];
  }
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    return [target];
  }
  return fs
    .readdirSync(target, { withFileTypes: true })
    .flatMap((entry) => walkFiles(path.join(target, entry.name)));
};
const jsonWrite = (target, value) => {
  fs.writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

const roots = [
  'output-evidence/day70',
  'scripts/ci/day70',
  'docs/qa/android/day70',
];
const explicitFiles = [
  'backend/src/config/env.ts',
  'backend/tests/env.test.ts',
  'backend/tests/day70.prisma-transaction.integration.test.ts',
  'docs/engineering/day70_phase2_fix_retest_status.md',
  'docs/management/gates/D70-ENTRY-20260731.json',
  'docs/management/gates/D70-ALLOWLIST-DELTA-20260731.json',
  'docs/management/gates/D70-EXIT-20260731.json',
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
];
const excluded = new Set([
  relativeToRoot(manifestPath),
  relativeToRoot(validationPath),
]);
const selectedPaths = [
  ...roots.flatMap((item) => walkFiles(path.join(root, item))),
  ...explicitFiles.map((item) => path.join(root, item)),
]
  .filter((item) => fs.existsSync(item) && fs.statSync(item).isFile())
  .map(relativeToRoot)
  .filter((item) => !excluded.has(item));
const uniquePaths = [...new Set(selectedPaths)].sort();

const textExtensions = new Set([
  '.cjs',
  '.json',
  '.md',
  '.mjs',
  '.ps1',
  '.ts',
  '.txt',
  '.xml',
]);
const secretPatterns = [
  { id: 'private-key', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u },
  { id: 'jwt', regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/u },
  { id: 'openai-key', regex: /\bsk-[A-Za-z0-9_-]{20,}\b/u },
  { id: 'bearer-token', regex: /\bAuthorization\s*:\s*Bearer\s+[A-Za-z0-9._~-]{20,}/iu },
  {
    id: 'database-password',
    regex: /postgres(?:ql)?:\/\/[^:/\s]+:[^@/\s]+@/iu,
  },
  {
    id: 'assigned-secret',
    regex: /\b(?:SERVICE_ROLE_KEY|ACCESS_TOKEN|REFRESH_TOKEN|API_KEY)\s*[:=]\s*["'][^"']{12,}["']/iu,
  },
];
const secretFindings = [];
const artifacts = uniquePaths.map((relativePath) => {
  const absolutePath = path.join(root, relativePath);
  const buffer = fs.readFileSync(absolutePath);
  if (
    textExtensions.has(path.extname(relativePath).toLowerCase()) &&
    buffer.length <= 10 * 1024 * 1024
  ) {
    const text = buffer.toString('utf8');
    for (const pattern of secretPatterns) {
      if (pattern.regex.test(text)) {
        secretFindings.push({ path: relativePath, pattern: pattern.id });
      }
    }
  }
  return {
    path: relativePath,
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
});

const manifest = {
  schemaVersion: 1,
  day: 70,
  status: secretFindings.length === 0 ? 'PASS' : 'FAIL',
  baselineCommit: 'b882788d575afb46a021285b211d1cc4b7f2a3a8',
  branch: 'feature/day40-rescue-create-20260723',
  artifactCount: artifacts.length,
  containsTestDataOnly: true,
  redactionStatus: secretFindings.length === 0 ? 'PASS' : 'FAIL',
  secretScan: {
    scannedTextFileMaxBytes: 10485760,
    patterns: secretPatterns.map((item) => item.id),
    findingCount: secretFindings.length,
    findings: secretFindings,
  },
  artifacts,
  generatedAt: new Date().toISOString(),
};
jsonWrite(manifestPath, manifest);

const reloaded = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const mismatches = [];
for (const artifact of reloaded.artifacts) {
  const absolutePath = path.join(root, artifact.path);
  if (!fs.existsSync(absolutePath)) {
    mismatches.push({ path: artifact.path, reason: 'missing' });
    continue;
  }
  const buffer = fs.readFileSync(absolutePath);
  const actual = {
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
  if (actual.bytes !== artifact.bytes || actual.sha256 !== artifact.sha256) {
    mismatches.push({
      path: artifact.path,
      reason: 'hash-or-size-mismatch',
      expected: { bytes: artifact.bytes, sha256: artifact.sha256 },
      actual,
    });
  }
}
const validation = {
  schemaVersion: 1,
  day: 70,
  status:
    reloaded.status === 'PASS' &&
    reloaded.artifactCount === reloaded.artifacts.length &&
    mismatches.length === 0
      ? 'PASS'
      : 'FAIL',
  manifest: relativeToRoot(manifestPath),
  manifestBytes: fs.statSync(manifestPath).size,
  manifestSha256: sha256(fs.readFileSync(manifestPath)),
  expectedArtifactCount: reloaded.artifactCount,
  validatedArtifactCount: reloaded.artifacts.length - mismatches.length,
  mismatchCount: mismatches.length,
  mismatches,
  secretScanStatus: reloaded.redactionStatus,
  validatedAt: new Date().toISOString(),
};
jsonWrite(validationPath, validation);

process.stdout.write(
  `${JSON.stringify({
    manifestStatus: manifest.status,
    artifactCount: manifest.artifactCount,
    secretFindings: secretFindings.length,
    validationStatus: validation.status,
    mismatches: mismatches.length,
  }, null, 2)}\n`,
);
if (manifest.status !== 'PASS' || validation.status !== 'PASS') {
  process.exitCode = 1;
}
