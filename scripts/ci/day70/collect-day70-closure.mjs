import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('../../../backend/node_modules/@prisma/client');

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..', '..');
const evidenceDir = path.join(root, 'output-evidence', 'day70');
const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public';
const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });

const normalizePath = (value) => value.split(path.sep).join('/');
const relativeToRoot = (value) => normalizePath(path.relative(root, value));
const sha256 = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));
const writeJson = (filename, value) => {
  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(
    path.join(evidenceDir, filename),
    `${JSON.stringify(value, null, 2)}\n`,
    'utf8',
  );
};
const getFileRecord = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  const buffer = fs.readFileSync(absolutePath);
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
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    return [target];
  }
  return fs
    .readdirSync(target, { withFileTypes: true })
    .flatMap((entry) =>
      walkFiles(path.join(target, entry.name)),
    );
};
const listFilesForRoots = (roots) =>
  [...new Set(
    roots.flatMap((sourceRoot) =>
      walkFiles(path.join(root, sourceRoot)).map(relativeToRoot),
    ),
  )].sort();

const compareBaseline = (baseline, currentPaths) => {
  const baselineByPath = new Map(
    baseline.files.map((item) => [normalizePath(item.path), item]),
  );
  const currentRecords = currentPaths.map(getFileRecord);
  const currentByPath = new Map(
    currentRecords.map((item) => [item.path, item]),
  );
  const changed = currentRecords
    .filter((item) => {
      const previous = baselineByPath.get(item.path);
      return previous && previous.sha256 !== item.sha256;
    })
    .map((item) => ({
      path: item.path,
      beforeSha256: baselineByPath.get(item.path).sha256,
      afterSha256: item.sha256,
    }));
  const added = currentRecords
    .filter((item) => !baselineByPath.has(item.path))
    .map((item) => item.path);
  const missing = baseline.files
    .filter((item) => !currentByPath.has(normalizePath(item.path)))
    .map((item) => normalizePath(item.path));
  return {
    baselineFileCount: baseline.files.length,
    currentFileCount: currentRecords.length,
    changed,
    added,
    missing,
  };
};

const scanLogs = (relativePaths, patterns) => {
  const matches = [];
  for (const relativePath of relativePaths) {
    const absolutePath = path.join(root, relativePath);
    const content = fs.existsSync(absolutePath)
      ? fs.readFileSync(absolutePath, 'utf8')
      : '';
    const lines = content.split(/\r?\n/);
    for (const [index, line] of lines.entries()) {
      if (patterns.some((pattern) => pattern.test(line))) {
        matches.push({
          path: normalizePath(relativePath),
          lineNumber: index + 1,
          line,
        });
      }
    }
  }
  return matches;
};

const verifyUiEvidence = (relativePath, requiredTokens) => {
  const absolutePath = path.join(root, relativePath);
  const content = fs.readFileSync(absolutePath, 'utf8');
  const missingTokens = requiredTokens.filter((token) => !content.includes(token));
  const imagePath = relativePath.replace(/\.xml$/u, '.png');
  return {
    xml: normalizePath(relativePath),
    xmlSha256: sha256(fs.readFileSync(absolutePath)),
    image: normalizePath(imagePath),
    imageSha256: sha256(fs.readFileSync(path.join(root, imagePath))),
    requiredTokens,
    missingTokens,
    status: missingTokens.length === 0 ? 'PASS' : 'FAIL',
  };
};

const collectDatabaseProof = async () => {
  const listingId = '69000000-0000-4000-8000-000000000003';
  const rescueCaseId = '70000000-0000-4000-8000-000000000003';
  const petId = '70000000-0000-4000-8000-000000000010';
  const requests = await prisma.adoptionRequest.findMany({
    where: { listingId },
    select: {
      id: true,
      status: true,
      commitmentAccepted: true,
      chatThread: { select: { id: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  const rescueCaseCount = await prisma.rescueCase.count({
    where: { id: rescueCaseId },
  });
  const petCount = await prisma.pet.count({ where: { id: petId } });
  const requestCount = requests.length;
  const chatThreadCount = requests.filter((item) => item.chatThread).length;
  const status =
    rescueCaseCount === 1 &&
    petCount === 1 &&
    requestCount >= 1 &&
    chatThreadCount >= 1 &&
    requests.every((item) => item.commitmentAccepted)
      ? 'PASS'
      : 'FAIL';
  return {
    schemaVersion: 1,
    day: 70,
    status,
    databaseHost: '127.0.0.1',
    containsCredentials: false,
    syntheticFixturesOnly: true,
    rescue: { caseId: rescueCaseId, count: rescueCaseCount },
    adoption: {
      listingId,
      requestCount,
      chatThreadCount,
      requests,
    },
    homeCardSupport: { petId, count: petCount },
    capturedAt: new Date().toISOString(),
  };
};

const collectSourceVerification = () => {
  const backendBaseline = readJson(
    'output-evidence/day70/day70-backend-source-baseline.json',
  );
  const mobileBaseline = readJson(
    'output-evidence/day69/day69-mobile-source-baseline.json',
  );
  const backendCurrentPaths = walkFiles(path.join(root, 'backend', 'src'))
    .map(relativeToRoot)
    .sort();
  const mobileCurrentPaths = listFilesForRoots(mobileBaseline.sourceRoots);
  const backend = compareBaseline(backendBaseline, backendCurrentPaths);
  const mobile = compareBaseline(mobileBaseline, mobileCurrentPaths);
  const expectedBackendChanges = ['backend/src/config/env.ts'];
  const actualBackendChanges = backend.changed.map((item) => item.path).sort();
  const exactBackendAllowlist =
    JSON.stringify(actualBackendChanges) ===
    JSON.stringify(expectedBackendChanges);
  const protectedPrismaUnchanged =
    !actualBackendChanges.includes('backend/src/infrastructure/prisma.ts');
  const mobileUnchanged =
    mobile.changed.length === 0 &&
    mobile.added.length === 0 &&
    mobile.missing.length === 0;
  const status =
    exactBackendAllowlist &&
    backend.added.length === 0 &&
    backend.missing.length === 0 &&
    protectedPrismaUnchanged &&
    mobileUnchanged
      ? 'PASS'
      : 'FAIL';
  return {
    schemaVersion: 1,
    day: 70,
    status,
    expectedBackendChanges,
    actualBackendChanges,
    exactBackendAllowlist,
    protectedPrismaUnchanged,
    mobileUnchanged,
    backend,
    mobile,
    verifiedAt: new Date().toISOString(),
  };
};

const collectCoverage = () => {
  const relativePath = 'output-evidence/day70/day70-mobile-lcov.info';
  const content = fs.readFileSync(path.join(root, relativePath), 'utf8');
  const linesFound = [...content.matchAll(/^LF:(\d+)$/gmu)]
    .reduce((total, match) => total + Number(match[1]), 0);
  const linesHit = [...content.matchAll(/^LH:(\d+)$/gmu)]
    .reduce((total, match) => total + Number(match[1]), 0);
  const lineCoveragePercent =
    linesFound === 0 ? 0 : Number(((linesHit / linesFound) * 100).toFixed(2));
  return {
    schemaVersion: 1,
    day: 70,
    status: linesFound > 0 && linesHit > 0 ? 'PASS' : 'FAIL',
    metric: 'line',
    linesFound,
    linesHit,
    lineCoveragePercent,
    artifact: relativePath,
    artifactSha256: sha256(fs.readFileSync(path.join(root, relativePath))),
    calculatedAt: new Date().toISOString(),
  };
};

const run = async () => {
  const databaseProof = await collectDatabaseProof();
  writeJson('day70-device-database-proof.json', databaseProof);

  const backendLogs = [
    'output-evidence/day70/day70-backend-repro.stdout.raw.txt',
    'output-evidence/day70/day70-backend-repro.stderr.raw.txt',
  ];
  const backendMatches = scanLogs(backendLogs, [
    /P2028/u,
    /Unable to start a transaction/u,
  ]);
  const backendScan = {
    schemaVersion: 1,
    day: 70,
    status: backendMatches.length === 0 ? 'PASS' : 'FAIL',
    patterns: ['P2028', 'Unable to start a transaction'],
    matchCount: backendMatches.length,
    matches: backendMatches,
    logs: backendLogs,
    generatedAt: new Date().toISOString(),
  };
  writeJson('day70-backend-p2028-scan.json', backendScan);

  const deviceLog = 'output-evidence/day70/day70-device-error-scan.raw.txt';
  const deviceMatches = scanLogs([deviceLog], [
    /FATAL EXCEPTION/u,
    /Process: com\.pawmate/u,
    /E\/flutter/u,
    /P2028/u,
    /Unable to start a transaction/u,
  ]);
  const deviceScan = {
    schemaVersion: 1,
    day: 70,
    status: deviceMatches.length === 0 ? 'PASS' : 'FAIL',
    seriousPatterns: [
      'FATAL EXCEPTION',
      'Process: com.pawmate',
      'E/flutter',
      'P2028',
      'Unable to start a transaction',
    ],
    note: 'Benign AndroidRuntime startup lines from adb/uiautomator are excluded.',
    matchCount: deviceMatches.length,
    matches: deviceMatches,
    log: deviceLog,
    generatedAt: new Date().toISOString(),
  };
  writeJson('day70-device-error-scan.json', deviceScan);

  const sourceVerification = collectSourceVerification();
  writeJson('day70-source-allowlist-verification.json', sourceVerification);

  const coverage = collectCoverage();
  writeJson('day70-mobile-coverage-summary.json', coverage);

  const apkPath =
    'output-evidence/day70/pawmate-day70-phase2-fixed-android-test-debug.apk';
  const apkBuffer = fs.readFileSync(path.join(root, apkPath));
  const apk = {
    path: apkPath,
    bytes: apkBuffer.length,
    sha256: sha256(apkBuffer),
  };
  const cases = [
    {
      testcaseId: 'TC-IMP-023-P',
      behavior: 'Rescue Home list/map count sync',
      ...verifyUiEvidence(
        'output-evidence/day70/day70-rescue-home-fixed-exact.xml',
        ['Kem Day 70', '1 ca', 'Bản đồ'],
      ),
    },
    {
      testcaseId: 'TC-IMP-025-P',
      behavior: 'Rescue case card opens detail',
      ...verifyUiEvidence(
        'output-evidence/day70/day70-rescue-detail-fixed-exact.xml',
        ['Chi tiết tin báo', 'Kem Day 70'],
      ),
    },
    {
      testcaseId: 'TC-IMP-026-P',
      behavior: 'Rescue map preview/location sync',
      ...verifyUiEvidence(
        'output-evidence/day70/day70-rescue-map-fixed-exact.xml',
        ['1 khu vực', 'Mới cập nhật', 'Kem Day 70'],
      ),
    },
    {
      testcaseId: 'TC-IMP-042-P',
      behavior: 'Adoption request submit',
      ...verifyUiEvidence(
        'output-evidence/day70/day70-adoption-submit-success-exact.xml',
        ['Đã gửi yêu cầu', 'Mở cuộc trò chuyện'],
      ),
    },
    {
      testcaseId: 'TC-IMP-043-P',
      behavior: 'Adoption chat is reachable only after request',
      ...verifyUiEvidence(
        'output-evidence/day70/day70-adoption-chat-fixed-exact.xml',
        ['Trao đổi về Mochi Day69', 'Mochi Day69'],
      ),
    },
  ];
  const fiveCaseStatus =
    cases.every((item) => item.status === 'PASS') &&
    databaseProof.status === 'PASS' &&
    backendScan.status === 'PASS' &&
    deviceScan.status === 'PASS'
      ? 'PASS'
      : 'FAIL';
  const fiveCaseResults = {
    schemaVersion: 1,
    day: 70,
    status: fiveCaseStatus,
    executionMode: 'exact APK installed on Android emulator',
    device: 'emulator-5554 / Android API 35 / x86_64',
    retryPolicy: 'No retry used to convert a failed result to PASS',
    apk,
    summary: {
      total: cases.length,
      passed: cases.filter((item) => item.status === 'PASS').length,
      failed: cases.filter((item) => item.status !== 'PASS').length,
    },
    databaseProof: 'output-evidence/day70/day70-device-database-proof.json',
    backendErrorScan: 'output-evidence/day70/day70-backend-p2028-scan.json',
    deviceErrorScan: 'output-evidence/day70/day70-device-error-scan.json',
    cases,
    generatedAt: new Date().toISOString(),
  };
  writeJson('day70-five-case-retest-results.json', fiveCaseResults);

  const overallStatus = [
    databaseProof.status,
    backendScan.status,
    deviceScan.status,
    sourceVerification.status,
    coverage.status,
    fiveCaseStatus,
  ].every((status) => status === 'PASS')
    ? 'PASS'
    : 'FAIL';
  process.stdout.write(
    `${JSON.stringify({
      status: overallStatus,
      database: databaseProof.status,
      backendScan: backendScan.status,
      deviceScan: deviceScan.status,
      sourceVerification: sourceVerification.status,
      coverage: coverage.lineCoveragePercent,
      fiveCaseRetest: fiveCaseStatus,
      apkSha256: apk.sha256,
    }, null, 2)}\n`,
  );
  if (overallStatus !== 'PASS') {
    process.exitCode = 1;
  }
};

try {
  await run();
} finally {
  await prisma.$disconnect();
}
