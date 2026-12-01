import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const evidenceDir = path.join(root, 'output-evidence', 'day71');
const baselinePath = path.join(evidenceDir, 'day71-source-baseline.json');
const outputPath = path.join(
  evidenceDir,
  'day71-source-input-verification.json',
);

const normalize = (value) => value.replaceAll('\\', '/');
const sha256 = (value) =>
  crypto.createHash('sha256').update(value).digest('hex');
const readJson = (absolutePath) =>
  JSON.parse(
    fs.readFileSync(absolutePath, 'utf8').replace(/^\uFEFF/u, ''),
  );
const inspectFile = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) {
    return { path: relativePath, exists: false, bytes: null, sha256: null };
  }
  const bytes = fs.readFileSync(absolutePath);
  return {
    path: normalize(relativePath),
    exists: true,
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};
const listFiles = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) return [];
  if (fs.statSync(absolutePath).isFile()) return [normalize(relativePath)];
  return fs
    .readdirSync(absolutePath, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(path.posix.join(normalize(relativePath), entry.name))
        : [path.posix.join(normalize(relativePath), entry.name)],
    );
};

const baseline = readJson(baselinePath);
const verifyGroup = (group) => {
  const frozen = baseline[group];
  const currentPaths = [
    ...new Set(baseline.sourceRoots[group].flatMap(listFiles)),
  ].sort();
  const current = currentPaths.map(inspectFile);
  const frozenByPath = new Map(frozen.files.map((file) => [file.path, file]));
  const currentByPath = new Map(current.map((file) => [file.path, file]));
  const added = currentPaths.filter((file) => !frozenByPath.has(file));
  const removed = frozen.files
    .map((file) => file.path)
    .filter((file) => !currentByPath.has(file));
  const modified = frozen.files
    .map((file) => file.path)
    .filter((file) => {
      const expected = frozenByPath.get(file);
      const actual = currentByPath.get(file);
      return (
        actual &&
        (expected.bytes !== actual.bytes ||
          expected.sha256 !== actual.sha256)
      );
    });
  const fingerprintSha256 = sha256(
    Buffer.from(
      current
        .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
        .join('\n'),
      'utf8',
    ),
  );
  return {
    status:
      added.length === 0 &&
      removed.length === 0 &&
      modified.length === 0 &&
      current.length === frozen.fileCount &&
      fingerprintSha256 === frozen.fingerprintSha256
        ? 'PASS'
        : 'FAIL',
    expectedFileCount: frozen.fileCount,
    actualFileCount: current.length,
    expectedFingerprintSha256: frozen.fingerprintSha256,
    actualFingerprintSha256: fingerprintSha256,
    added,
    removed,
    modified,
  };
};

const backend = verifyGroup('backend');
const mobile = verifyGroup('mobile');
const immutableInputs = [
  {
    path: 'docs/qa/pawmate_android_test_cases_v1.xlsx',
    expectedSha256:
      'dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86',
  },
  {
    path: 'output-evidence/day65/day65-workbook-data.json',
    expectedSha256:
      'a40f2d3b5a08f6f229e1a71e02932ba7675e25ea911a5a177d966577af68dcc1',
  },
  {
    path:
      'output-evidence/day70/pawmate-day70-phase2-fixed-android-test-debug.apk',
    expectedSha256:
      '522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e',
  },
].map((entry) => {
  const actual = inspectFile(entry.path);
  return {
    ...actual,
    expectedSha256: entry.expectedSha256,
    status:
      actual.exists && actual.sha256 === entry.expectedSha256
        ? 'PASS'
        : 'FAIL',
  };
});
const status =
  backend.status === 'PASS' &&
  mobile.status === 'PASS' &&
  immutableInputs.every((entry) => entry.status === 'PASS')
    ? 'PASS'
    : 'FAIL';
const result = {
  schemaVersion: 1,
  day: 71,
  status,
  rule:
    'Day 71 is a TEST lane: backend/mobile production sources and immutable inputs must remain byte-identical to entry.',
  baseline: normalize(path.relative(root, baselinePath)),
  backend,
  mobile,
  immutableInputs,
  verifiedAt: new Date().toISOString(),
};

fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result, null, 2));
if (status !== 'PASS') process.exitCode = 1;
