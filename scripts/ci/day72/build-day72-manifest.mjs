import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const outputDir = path.join(root, 'output-evidence', 'day72');
const manifestPath = path.join(outputDir, 'day72-evidence-manifest.json');
const validationPath = path.join(
  outputDir,
  'day72-evidence-manifest-validation.json',
);
const normalize = (value) => value.replaceAll('\\', '/');
const relative = (absolutePath) => normalize(path.relative(root, absolutePath));
const sha256 = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');
const walk = (target) => {
  if (!fs.existsSync(target)) return [];
  if (fs.statSync(target).isFile()) return [target];
  return fs
    .readdirSync(target, { withFileTypes: true })
    .flatMap((entry) => walk(path.join(target, entry.name)));
};
const writeJson = (target, value) =>
  fs.writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');

const roots = [
  'output-evidence/day72',
  'scripts/ci/day72',
  'docs/qa/android/day72',
];
const explicitFiles = [
  'docs/engineering/day72_android_edge_fix_status.md',
  'docs/management/gates/D72-ENTRY-20260731.json',
  'docs/management/gates/D72-ALLOWLIST-ADDENDUM-20260731.json',
  'docs/management/gates/D72-EXIT-20260731.json',
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
];
const excluded = new Set([relative(manifestPath), relative(validationPath)]);
const paths = [
  ...roots.flatMap((item) => walk(path.join(root, item))),
  ...explicitFiles.map((item) => path.join(root, item)),
]
  .filter((item) => fs.existsSync(item) && fs.statSync(item).isFile())
  .map(relative)
  .filter((item) => !excluded.has(item));
const uniquePaths = [...new Set(paths)].sort();

const textExtensions = new Set([
  '.cjs',
  '.json',
  '.md',
  '.mjs',
  '.ps1',
  '.txt',
  '.xml',
]);
const secretPatterns = [
  {
    id: 'private-key',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u,
  },
  {
    id: 'jwt',
    regex:
      /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/u,
  },
  { id: 'openai-key', regex: /\bsk-[A-Za-z0-9_-]{20,}\b/u },
  {
    id: 'bearer-token',
    regex: /\bAuthorization\s*:\s*Bearer\s+[A-Za-z0-9._~-]{20,}/iu,
  },
  {
    id: 'database-password',
    regex: /postgres(?:ql)?:\/\/[^:/\s]+:[^@/\s]+@/iu,
  },
  {
    id: 'assigned-secret',
    regex:
      /\b(?:SERVICE_ROLE_KEY|ACCESS_TOKEN|REFRESH_TOKEN|API_KEY)\s*[:=]\s*["'][^"']{12,}["']/iu,
  },
];
const secretFindings = [];
const formatFindings = [];
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const artifacts = uniquePaths.map((relativePath) => {
  const absolutePath = path.join(root, relativePath);
  const bytes = fs.readFileSync(absolutePath);
  const extension = path.extname(relativePath).toLowerCase();
  if (textExtensions.has(extension) && bytes.length <= 10 * 1024 * 1024) {
    const text = bytes.toString('utf8');
    for (const pattern of secretPatterns) {
      if (pattern.regex.test(text)) {
        secretFindings.push({ path: relativePath, pattern: pattern.id });
      }
    }
    if (extension === '.json') {
      try {
        JSON.parse(text.replace(/^\uFEFF/u, ''));
      } catch (error) {
        formatFindings.push({
          path: relativePath,
          format: 'json',
          error: String(error),
        });
      }
    }
  }
  if (extension === '.png' && !bytes.subarray(0, 8).equals(pngSignature)) {
    formatFindings.push({ path: relativePath, format: 'png-signature' });
  }
  return {
    path: relativePath,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
});

const manifestStatus =
  secretFindings.length === 0 && formatFindings.length === 0
    ? 'PASS'
    : 'FAIL';
const manifest = {
  schemaVersion: 1,
  day: 72,
  status: manifestStatus,
  lane: 'FIX/INTEGRATION',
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
  formatValidation: {
    findingCount: formatFindings.length,
    findings: formatFindings,
  },
  artifacts,
  generatedAt: new Date().toISOString(),
};
writeJson(manifestPath, manifest);

const frozen = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const mismatches = [];
for (const artifact of frozen.artifacts) {
  const absolutePath = path.join(root, artifact.path);
  if (!fs.existsSync(absolutePath)) {
    mismatches.push({ path: artifact.path, reason: 'missing' });
    continue;
  }
  const bytes = fs.readFileSync(absolutePath);
  if (
    bytes.length !== artifact.bytes ||
    sha256(bytes) !== artifact.sha256
  ) {
    mismatches.push({ path: artifact.path, reason: 'hash-or-size-mismatch' });
  }
}
const validationStatus =
  frozen.status === 'PASS' &&
  frozen.artifactCount === frozen.artifacts.length &&
  mismatches.length === 0
    ? 'PASS'
    : 'FAIL';
const validation = {
  schemaVersion: 1,
  day: 72,
  status: validationStatus,
  manifest: relative(manifestPath),
  manifestBytes: fs.statSync(manifestPath).size,
  manifestSha256: sha256(fs.readFileSync(manifestPath)),
  expectedArtifactCount: frozen.artifactCount,
  validatedArtifactCount: frozen.artifacts.length - mismatches.length,
  mismatchCount: mismatches.length,
  mismatches,
  secretScanStatus: frozen.redactionStatus,
  formatValidationStatus:
    frozen.formatValidation.findingCount === 0 ? 'PASS' : 'FAIL',
  validatedAt: new Date().toISOString(),
};
writeJson(validationPath, validation);

console.log(
  JSON.stringify(
    {
      manifestStatus,
      artifactCount: artifacts.length,
      secretFindings: secretFindings.length,
      formatFindings: formatFindings.length,
      validationStatus,
      mismatches: mismatches.length,
    },
    null,
    2,
  ),
);
if (manifestStatus !== 'PASS' || validationStatus !== 'PASS') {
  process.exitCode = 1;
}
