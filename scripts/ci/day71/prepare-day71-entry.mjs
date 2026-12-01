import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..', '..');
const outputDir = path.join(root, 'output-evidence', 'day71');
const gatePath = path.join(
  root,
  'docs',
  'management',
  'gates',
  'D71-ENTRY-20260731.json',
);
const sourceBaselinePath = path.join(outputDir, 'day71-source-baseline.json');
const selectorPath = path.join(outputDir, 'day71-testcase-selector.json');
fs.mkdirSync(outputDir, { recursive: true });

const normalizePath = (value) => value.split(path.sep).join('/');
const sha256 = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');
const readJson = (relativePath) =>
  JSON.parse(
    fs.readFileSync(path.join(root, relativePath), 'utf8').replace(/^\uFEFF/u, ''),
  );
const inspect = (relativePath) => {
  const buffer = fs.readFileSync(path.join(root, relativePath));
  return {
    path: normalizePath(relativePath),
    bytes: buffer.length,
    sha256: sha256(buffer),
  };
};
const walkFiles = (target) => {
  if (!fs.existsSync(target)) {
    return [];
  }
  if (fs.statSync(target).isFile()) {
    return [target];
  }
  return fs
    .readdirSync(target, { withFileTypes: true })
    .flatMap((entry) => walkFiles(path.join(target, entry.name)));
};
const filesForRoots = (roots) =>
  [...new Set(
    roots.flatMap((sourceRoot) =>
      walkFiles(path.join(root, sourceRoot)).map((absolutePath) =>
        normalizePath(path.relative(root, absolutePath)),
      ),
    ),
  )].sort();
const fingerprint = (records) =>
  sha256(
    Buffer.from(
      records
        .map((item) => `${item.sha256} ${item.bytes} ${item.path}`)
        .join('\n'),
      'utf8',
    ),
  );

const day70Exit = readJson('docs/management/gates/D70-EXIT-20260731.json');
const day70ManifestValidation = readJson(
  'output-evidence/day70/day70-evidence-manifest-validation.json',
);
const day65Exit = readJson('docs/management/gates/D65-EXIT-20260730.json');
const day65WorkbookData = readJson(
  'output-evidence/day65/day65-workbook-data.json',
);
const day65Freeze = readJson(
  'docs/qa/test-data/day65_test_data_freeze.json',
);
if (
  day70Exit.status !== 'PASS' ||
  day70Exit.releaseGate !== 'PASS' ||
  day70ManifestValidation.status !== 'PASS'
) {
  throw new Error('Day 71 cannot open: Day 70 exit/manifest is not PASS.');
}
if (day65Exit.status !== 'PASS' || day65Freeze.status !== 'PASS') {
  throw new Error('Day 71 cannot open: Day 65 edge pack is not frozen PASS.');
}

const workbook = inspect('docs/qa/pawmate_android_test_cases_v1.xlsx');
if (workbook.sha256 !== day65Exit.artifacts.workbookSha256) {
  throw new Error('Day 71 cannot open: Day 65 workbook hash drifted.');
}
const apk = inspect(
  'output-evidence/day70/pawmate-day70-phase2-fixed-android-test-debug.apk',
);
if (apk.sha256 !== day70Exit.exactBuild.sha256) {
  throw new Error('Day 71 cannot open: Day 70 APK hash mismatch.');
}

const selectedCases = day65WorkbookData.testCases
  .filter((item) =>
    /^output-evidence\/day71\//u.test(item.evidencePath ?? ''),
  )
  .sort((left, right) => left.executionOrder - right.executionOrder);
const invalidCases = selectedCases.filter(
  (item) =>
    !['P0', 'P1'].includes(item.priority) ||
    item.executionStatus !== 'NOT_EXECUTED' ||
    !/^(TC-ST-\d{2}|TC-X-\d{3})$/u.test(item.tcId),
);
if (
  selectedCases.length !== 32 ||
  invalidCases.length !== 0 ||
  selectedCases.filter((item) => item.priority === 'P0').length !== 14 ||
  selectedCases.filter((item) => item.priority === 'P1').length !== 18
) {
  throw new Error('Day 71 selector contract is not exact 32 = P0 14 + P1 18.');
}
const selector = {
  schemaVersion: 1,
  day: 71,
  status: 'FROZEN',
  source: inspect('output-evidence/day65/day65-workbook-data.json'),
  sourceWorkbook: workbook,
  selectedCount: selectedCases.length,
  priorities: {
    P0: selectedCases.filter((item) => item.priority === 'P0').length,
    P1: selectedCases.filter((item) => item.priority === 'P1').length,
  },
  groups: {
    sharedStates: selectedCases.filter((item) => item.tcId.startsWith('TC-ST-')).length,
    crossCutting: selectedCases.filter((item) => item.tcId.startsWith('TC-X-')).length,
  },
  selectedCases,
  frozenAt: new Date().toISOString(),
};
fs.writeFileSync(selectorPath, `${JSON.stringify(selector, null, 2)}\n`, 'utf8');

const day69MobileBaseline = readJson(
  'output-evidence/day69/day69-mobile-source-baseline.json',
);
const sourceRoots = {
  backend: ['backend/src', 'backend/prisma', 'backend/package.json', 'backend/package-lock.json'],
  mobile: day69MobileBaseline.sourceRoots,
};
const backendFiles = filesForRoots(sourceRoots.backend).map(inspect);
const mobileFiles = filesForRoots(sourceRoots.mobile).map(inspect);
const sourceBaseline = {
  schemaVersion: 1,
  day: 71,
  status: 'FROZEN',
  capturedAt: new Date().toISOString(),
  sourceRoots,
  backend: {
    fileCount: backendFiles.length,
    fingerprintSha256: fingerprint(backendFiles),
    files: backendFiles,
  },
  mobile: {
    fileCount: mobileFiles.length,
    fingerprintSha256: fingerprint(mobileFiles),
    files: mobileFiles,
  },
};
fs.writeFileSync(
  sourceBaselinePath,
  `${JSON.stringify(sourceBaseline, null, 2)}\n`,
  'utf8',
);

const gate = {
  schemaVersion: 1,
  gateId: 'D71-ENTRY-20260731',
  day: 71,
  lane: 'TEST',
  status: 'PASS',
  openedAt: new Date().toISOString(),
  dependencies: {
    day70Exit: inspect('docs/management/gates/D70-EXIT-20260731.json'),
    day70ManifestValidation: inspect(
      'output-evidence/day70/day70-evidence-manifest-validation.json',
    ),
    day65Exit: inspect('docs/management/gates/D65-EXIT-20260730.json'),
    day65TestDataFreeze: inspect(
      'docs/qa/test-data/day65_test_data_freeze.json',
    ),
  },
  exactBuild: apk,
  testcaseSelector: {
    path: normalizePath(path.relative(root, selectorPath)),
    selected: 32,
    P0: 14,
    P1: 18,
    sharedStates: 24,
    crossCutting: 8,
  },
  sourceBaseline: {
    path: normalizePath(path.relative(root, sourceBaselinePath)),
    backendFiles: backendFiles.length,
    backendFingerprintSha256: sourceBaseline.backend.fingerprintSha256,
    mobileFiles: mobileFiles.length,
    mobileFingerprintSha256: sourceBaseline.mobile.fingerprintSha256,
  },
  allowlist: [
    'scripts/ci/day71/**',
    'output-evidence/day71/**',
    'docs/qa/android/day71/**',
    'docs/engineering/day71_android_edge_lifecycle_status.md',
    'docs/management/gates/D71-*.json',
    'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
    'D:/My Playground/Knowledge log/knowledge_*.md',
  ],
  denylist: [
    'backend/**',
    'mobile/**',
    'docs/qa/pawmate_android_test_cases_v1.xlsx',
    'docs/qa/test-data/day65_*',
    'historical Day 65-70 evidence and exit gates',
  ],
  rollback: {
    rule: 'Delete only Day 71 support artifacts; never reset the dirty worktree.',
    sourceBaseline: normalizePath(path.relative(root, sourceBaselinePath)),
  },
  requiredProof: [
    'Execute all 32 selected P0/P1 cases; no NOT_EXECUTED result.',
    'Permission deny/revoke and location fallback evidence.',
    'Offline/reconnect, background/resume and process-restart persistence evidence.',
    'Keyboard/inset, picker/media denial and retry evidence.',
    'Deep-link/notification and five-tab restoration evidence.',
    'Fatal/ANR/data-loss/permission-leak triage.',
    'Full regression, source freeze, manifest validation and owned-runtime teardown.',
  ],
  branch: execFileSync('git', ['branch', '--show-current'], {
    cwd: root,
    encoding: 'utf8',
  }).trim(),
  head: execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
  }).trim(),
  dirtyEntries: execFileSync('git', ['status', '--short'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split(/\r?\n/u)
    .filter(Boolean).length,
};
fs.writeFileSync(gatePath, `${JSON.stringify(gate, null, 2)}\n`, 'utf8');
process.stdout.write(
  `${JSON.stringify({
    gate: gate.status,
    selector: gate.testcaseSelector,
    apk: apk.sha256,
    source: gate.sourceBaseline,
  }, null, 2)}\n`,
);
