import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const output = path.join(root, 'output-evidence', 'day72');
const sourceResultPath = path.join(output, 'day72-full-gates-result.json');
const archivedResultPath = path.join(
  output,
  'day72-full-gates-first-run-result.json',
);
const archiveManifestPath = path.join(
  output,
  'day72-full-gates-first-run-archive.json',
);
const sha256 = (bytes) =>
  crypto.createHash('sha256').update(bytes).digest('hex');
const relative = (absolutePath) =>
  path.relative(root, absolutePath).replaceAll('\\', '/');
const copy = (source, target) => {
  fs.copyFileSync(source, target);
  const bytes = fs.readFileSync(target);
  return {
    path: relative(target),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};

if (!fs.existsSync(sourceResultPath)) {
  throw new Error('Day 72 first full-gate result does not exist.');
}
const result = JSON.parse(fs.readFileSync(sourceResultPath, 'utf8'));
if (result.status !== 'FAIL' || result.retries !== 0) {
  throw new Error('Only the original no-retry FAIL result may be archived.');
}

const artifacts = [];
for (const gate of result.gates) {
  const source = path.join(root, gate.rawLog);
  const targetName = path
    .basename(source)
    .replace(/\.raw\.txt$/u, '.first-run.raw.txt');
  const target = path.join(output, targetName);
  artifacts.push(copy(source, target));
  gate.rawLog = relative(target);
}
for (const file of [
  'day72-mobile-lcov.info',
  'day72-backend-lcov.info',
]) {
  const source = path.join(output, file);
  if (!fs.existsSync(source)) continue;
  const target = path.join(
    output,
    file.replace(/\.info$/u, '.first-run.info'),
  );
  artifacts.push(copy(source, target));
}
const failureDir = path.join(root, 'mobile', 'test', 'visual', 'failures');
for (const suffix of [
  'testImage.png',
  'masterImage.png',
  'maskedDiff.png',
  'isolatedDiff.png',
]) {
  const source = path.join(
    failureDir,
    `p2-09-adoption-swipe-deck-390x844_${suffix}`,
  );
  if (!fs.existsSync(source)) continue;
  const target = path.join(output, `day72-p2-09-diagnostic-${suffix}`);
  artifacts.push(copy(source, target));
}

result.archive = {
  immutableFirstRun: true,
  archivedAt: new Date().toISOString(),
  note:
    'This preserves the no-retry first full-gate FAIL. Later remediation results must use separate canonical logs.',
};
fs.writeFileSync(
  archivedResultPath,
  `${JSON.stringify(result, null, 2)}\n`,
  'utf8',
);
artifacts.push({
  path: relative(archivedResultPath),
  bytes: fs.statSync(archivedResultPath).size,
  sha256: sha256(fs.readFileSync(archivedResultPath)),
});

const archive = {
  schemaVersion: 1,
  day: 72,
  status: 'PASS',
  immutableFirstRun: true,
  sourceResultStatus: result.status,
  sourceRetries: result.retries,
  artifactCount: artifacts.length,
  artifacts,
  generatedAt: new Date().toISOString(),
};
fs.writeFileSync(
  archiveManifestPath,
  `${JSON.stringify(archive, null, 2)}\n`,
  'utf8',
);
console.log(JSON.stringify(archive, null, 2));
