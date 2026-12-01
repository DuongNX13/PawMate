import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const outputDir = path.join(root, 'output-evidence', 'day68');
fs.mkdirSync(outputDir, { recursive: true });

const readJson = (relativePath) =>
  JSON.parse(
    fs
      .readFileSync(path.join(root, relativePath), 'utf8')
      .replace(/^\uFEFF/, ''),
  );
const sha256 = (filePath) =>
  crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');

const expectedApk = {
  path: 'output-evidence/day67/pawmate-day67-blocker-fixed-android-test-debug.apk',
  bytes: 234399599,
  sha256: '522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e',
};

const checks = [];
const check = (id, passed, actual, expected) => {
  checks.push({
    id,
    status: passed ? 'PASS' : 'FAIL',
    actual,
    expected,
  });
};

const entry = readJson('docs/management/gates/D68-ENTRY-20260730.json');
const exit = readJson('docs/management/gates/D68-EXIT-20260730.json');
const closure = readJson(
  'docs/management/gates/D67-BLOCKER-CLOSURE-20260730.json',
);
const apkRecord = readJson('output-evidence/day67/day67-fixed-apk.json');
const blackbox = readJson(
  'output-evidence/day67/d67-p1-im009-blackbox-result.json',
);
const manifestValidation = readJson(
  'output-evidence/day67/day67-evidence-manifest-validation.json',
);

const resultFiles = [
  'output-evidence/day67/p1-im009-targeted-regression-after-fix-result.json',
  'output-evidence/day67/pet-router-regression-after-blocker-fix-result.json',
  'output-evidence/day67/full-mobile-regression-after-blocker-fix-result.json',
  'output-evidence/day67/full-mobile-coverage-after-blocker-fix-result.json',
  'output-evidence/day67/flutter-analyze-after-blocker-fix-result.json',
  'output-evidence/day67/android-build-after-blocker-fix-result.json',
  'output-evidence/day67/day21-device-p1-im009-env-corrected-rerun-result.json',
];

check('D68_ENTRY', entry.status === 'PASS', entry.status, 'PASS');
check(
  'D68_EXIT_RELEASE_GATE',
  exit.releaseGate === 'PASS',
  exit.releaseGate,
  'PASS',
);
check(
  'D67_BLOCKER_CLOSURE_RELEASE_GATE',
  closure.releaseGate === 'PASS',
  closure.releaseGate,
  'PASS',
);
check(
  'OPEN_BLOCKING_DEFECTS',
  closure.openBlockingDefects.length === 0,
  closure.openBlockingDefects.length,
  0,
);
check(
  'MANDATORY_P0_P1',
  closure.acceptance.mandatoryP0P1 === '48/48 executed; 48/48 PASS',
  closure.acceptance.mandatoryP0P1,
  '48/48 executed; 48/48 PASS',
);

for (const relativePath of resultFiles) {
  const result = readJson(relativePath);
  const passed =
    result.exitCode === 0 &&
    (result.status === undefined || result.status === 'PASS');
  check(
    `RESULT_${path.basename(relativePath, '.json').toUpperCase()}`,
    passed,
    { exitCode: result.exitCode, status: result.status ?? null },
    { exitCode: 0, status: 'PASS_OR_OMITTED' },
  );
}

const apkPath = path.join(root, expectedApk.path);
const apkStat = fs.statSync(apkPath);
const actualApkSha = sha256(apkPath);
check('APK_BYTES', apkStat.size === expectedApk.bytes, apkStat.size, expectedApk.bytes);
check(
  'APK_SHA256',
  actualApkSha === expectedApk.sha256,
  actualApkSha,
  expectedApk.sha256,
);
check(
  'APK_RECORD',
  apkRecord.status === 'PASS' &&
    apkRecord.testOnly === true &&
    apkRecord.sha256 === expectedApk.sha256,
  {
    status: apkRecord.status,
    testOnly: apkRecord.testOnly,
    sha256: apkRecord.sha256,
  },
  {
    status: 'PASS',
    testOnly: true,
    sha256: expectedApk.sha256,
  },
);

check(
  'EXACT_APK_BLACKBOX',
  blackbox.status === 'PASS' &&
    blackbox.p106Reached === true &&
    blackbox.apkSha256 === expectedApk.sha256,
  {
    status: blackbox.status,
    p106Reached: blackbox.p106Reached,
    apkSha256: blackbox.apkSha256,
  },
  {
    status: 'PASS',
    p106Reached: true,
    apkSha256: expectedApk.sha256,
  },
);
check(
  'EVIDENCE_MANIFEST',
  manifestValidation.status === 'PASS' &&
    manifestValidation.verifiedFiles === manifestValidation.expectedFiles &&
    manifestValidation.mismatches.length === 0,
  {
    status: manifestValidation.status,
    verifiedFiles: manifestValidation.verifiedFiles,
    expectedFiles: manifestValidation.expectedFiles,
    mismatches: manifestValidation.mismatches.length,
  },
  {
    status: 'PASS',
    verifiedFiles: 213,
    expectedFiles: 213,
    mismatches: 0,
  },
);

const petDetailPath = path.join(
  root,
  'mobile',
  'lib',
  'features',
  'pets',
  'presentation',
  'pet_detail_screen.dart',
);
const petDetailSource = fs.readFileSync(petDetailPath, 'utf8');
check(
  'SOURCE_FIX_PRESENT',
  petDetailSource.includes("context.go('/pets/list')"),
  petDetailSource.includes("context.go('/pets/list')"),
  true,
);

const failed = checks.filter((item) => item.status === 'FAIL');
const report = {
  schemaVersion: 1,
  day: 68,
  verificationType: 'LIVE_CLOSURE_AUDIT',
  verifiedAt: new Date().toISOString(),
  status: failed.length === 0 ? 'PASS' : 'FAIL',
  releaseGate: failed.length === 0 ? 'PASS' : 'FAIL',
  firstAttempt: {
    status: 'VERIFIER_ERROR',
    classification: 'UTF8_BOM_JSON_READER',
    productChecksStarted: false,
    evidence:
      'output-evidence/day68/day68-live-closure-verification-first-attempt.json',
  },
  sourceContract: {
    type: 'FIX_INTEGRATION',
    roadmap:
      'docs/management/pawmate_v1_day_by_day_roadmap_v1_1_2026-07-13.md#day-68---android-phase-1-fix-va-retest',
  },
  exactBuild: expectedApk,
  checks,
  failures: failed,
  nonblockingResiduals: closure.openNonblockingDefects,
  next:
    failed.length === 0
      ? 'Day 69 entry may consume the exact fixed APK.'
      : 'Stop before Day 69 and resolve the failed Day 68 check.',
};

const outputPath = path.join(outputDir, 'day68-live-closure-verification.json');
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
process.exitCode = failed.length === 0 ? 0 : 1;
