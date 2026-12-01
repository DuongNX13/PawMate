import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const entryPath = path.join(
  root,
  'docs',
  'management',
  'gates',
  'D72-ENTRY-20260731.json',
);
const addendumPath = path.join(
  root,
  'docs',
  'management',
  'gates',
  'D72-ALLOWLIST-ADDENDUM-20260731.json',
);
const day71BaselinePath = path.join(
  root,
  'output-evidence',
  'day71',
  'day71-source-baseline.json',
);
const day72BaselinePath = path.join(
  root,
  'output-evidence',
  'day72',
  'day72-source-baseline.json',
);
const outputPath = path.join(
  root,
  'output-evidence',
  'day72',
  'day72-source-allowlist-verification.json',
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
    return {
      path: normalize(relativePath),
      exists: false,
      bytes: null,
      sha256: null,
    };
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

const entry = readJson(entryPath);
const addendum = readJson(addendumPath);
const day71 = readJson(day71BaselinePath);
const day72 = readJson(day72BaselinePath);
const addendumAllowlist = addendum.allowlistAddition.map((file) => file.path);
const sourceAllowlist = new Set([
  ...day72.sourceAllowlist,
  ...addendumAllowlist,
]);
const productionAllowlist = new Set(
  [...sourceAllowlist].filter(
    (item) => item.startsWith('backend/src/') || item.startsWith('mobile/lib/'),
  ),
);
const testAllowlist = new Set(
  [...sourceAllowlist].filter(
    (item) =>
      item.startsWith('backend/tests/') || item.startsWith('mobile/test/'),
  ),
);

const compareGroup = (group) => {
  const frozen = day71[group];
  const frozenByPath = new Map(
    frozen.files.map((file) => [file.path, file]),
  );
  const currentPaths = [
    ...new Set(day71.sourceRoots[group].flatMap(listFiles)),
  ].sort();
  const current = currentPaths.map(inspectFile);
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
  const changed = [...new Set([...added, ...removed, ...modified])].sort();
  const outsideAllowlist = changed.filter(
    (file) => !productionAllowlist.has(file),
  );
  const expectedChangesMissing = [...productionAllowlist]
    .filter((file) =>
      group === 'backend'
        ? file.startsWith('backend/')
        : file.startsWith('mobile/'),
    )
    .filter((file) => !changed.includes(file))
    .sort();
  return {
    status:
      outsideAllowlist.length === 0 &&
      expectedChangesMissing.length === 0
        ? 'PASS'
        : 'FAIL',
    frozenFileCount: frozen.fileCount,
    currentFileCount: current.length,
    changedCount: changed.length,
    changed,
    added,
    removed,
    modified,
    outsideAllowlist,
    expectedChangesMissing,
  };
};

const allowedFiles = [...day72.files, ...addendum.allowlistAddition].map(
  (expected) => {
  const actual = inspectFile(expected.path);
  const changed =
    expected.exists !== actual.exists ||
    expected.bytes !== actual.bytes ||
    expected.sha256 !== actual.sha256;
  return {
    path: expected.path,
    baselineExists: expected.exists,
    currentExists: actual.exists,
    baselineBytes: expected.bytes,
    currentBytes: actual.bytes,
    baselineSha256: expected.sha256,
    currentSha256: actual.sha256,
    changed,
    status: changed && actual.exists ? 'PASS' : 'FAIL',
  };
  },
);

const entryOpenedAt = new Date(entry.openedAt);
const isGeneratedTestDiagnostic = (relativePath) =>
  relativePath.startsWith('mobile/test/visual/failures/');
const changedTestFilesByTimestamp = [
  ...listFiles('backend/tests'),
  ...listFiles('mobile/test'),
]
  .filter((relativePath) => !isGeneratedTestDiagnostic(relativePath))
  .filter((relativePath) => {
    const modifiedAt = fs.statSync(path.join(root, relativePath)).mtime;
    return modifiedAt > entryOpenedAt;
  })
  .sort();
const testFilesOutsideAllowlist = changedTestFilesByTimestamp.filter(
  (file) => !testAllowlist.has(file),
);
const expectedTestChangesMissing = [...testAllowlist]
  .filter((file) => !changedTestFilesByTimestamp.includes(file))
  .sort();

const backend = compareGroup('backend');
const mobile = compareGroup('mobile');
const denylistStatus =
  backend.outsideAllowlist.length === 0 &&
  mobile.outsideAllowlist.length === 0
    ? 'PASS'
    : 'FAIL';
const allowedFilesStatus = allowedFiles.every(
  (file) => file.status === 'PASS',
)
  ? 'PASS'
  : 'FAIL';
const testTimestampStatus =
  testFilesOutsideAllowlist.length === 0 &&
  expectedTestChangesMissing.length === 0
    ? 'PASS'
    : 'FAIL';
const status =
  backend.status === 'PASS' &&
  mobile.status === 'PASS' &&
  denylistStatus === 'PASS' &&
  allowedFilesStatus === 'PASS' &&
  testTimestampStatus === 'PASS'
    ? 'PASS'
    : 'FAIL';
const result = {
  schemaVersion: 1,
  day: 72,
  status,
  rule:
    'Relative to the frozen Day 71 production baseline, Day 72 entry timestamp and approved golden addendum, every Day 72 production/test change must be explicitly allowlisted; denylisted dependency, schema, configuration, asset and historical source inputs must remain byte-identical.',
  entry: normalize(path.relative(root, entryPath)),
  allowlistAddendum: normalize(path.relative(root, addendumPath)),
  productionBaseline: normalize(path.relative(root, day71BaselinePath)),
  allowlistBaseline: normalize(path.relative(root, day72BaselinePath)),
  sourceAllowlistCount: sourceAllowlist.size,
  productionAllowlistCount: productionAllowlist.size,
  testAllowlistCount: testAllowlist.size,
  backend,
  mobile,
  allowedFilesStatus,
  allowedFiles,
  testTimestampProof: {
    status: testTimestampStatus,
    entryOpenedAt: entry.openedAt,
    changedFiles: changedTestFilesByTimestamp,
    outsideAllowlist: testFilesOutsideAllowlist,
    expectedChangesMissing: expectedTestChangesMissing,
    note:
      'Test source roots were not part of the Day 71 production baseline, so their post-entry filesystem mtimes are checked against the exact Day 72 test allowlist. Generated visual/failures diagnostics are evidence, not test source, and are excluded.',
  },
  denylistStatus,
  verifiedAt: new Date().toISOString(),
};

fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(
  JSON.stringify(
    {
      status,
      productionChanges:
        backend.changedCount + mobile.changedCount,
      allowedFilesStatus,
      testTimestampStatus,
      denylistStatus,
      outsideProductionAllowlist:
        backend.outsideAllowlist.length + mobile.outsideAllowlist.length,
      outsideTestAllowlist: testFilesOutsideAllowlist.length,
    },
    null,
    2,
  ),
);
if (status !== 'PASS') process.exitCode = 1;
