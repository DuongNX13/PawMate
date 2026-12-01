import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '..');
const outputDir = path.join(root, 'output-evidence', 'day71');
const normalize = (value) => value.replaceAll('\\', '/');
const readText = (relativePath) =>
  fs
    .readFileSync(path.join(root, relativePath), 'utf8')
    .replace(/^\uFEFF/u, '');
const readJson = (relativePath) => JSON.parse(readText(relativePath));
const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));
const sha256 = (relativePath) =>
  crypto
    .createHash('sha256')
    .update(fs.readFileSync(path.join(root, relativePath)))
    .digest('hex');
const writeJson = (relativePath, value) => {
  const absolutePath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  fs.writeFileSync(absolutePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

const selector = readJson(
  'output-evidence/day71/day71-testcase-selector.json',
);
const fullGates = readJson(
  'output-evidence/day71/day71-full-gates-result.json',
);
const focusedMobile = readJson(
  'output-evidence/day71/day71-focused-mobile-result.json',
);
const focusedBackend = readJson(
  'output-evidence/day71/day71-focused-backend-result.json',
);
const sourceFreeze = readJson(
  'output-evidence/day71/day71-source-input-verification.json',
);

const stateCompanions = {
  'TC-ST-01': [
    'mobile/test/features/pets/pet_screens_day18_test.dart',
    'pet detail exposes loading, offline, and avatar fallback states',
  ],
  'TC-ST-02': [
    'mobile/test/features/pets/pet_screens_day18_test.dart',
    'P1-05 renders the network error and recovery action',
  ],
  'TC-ST-03': [
    'mobile/test/features/pets/pet_screens_day18_test.dart',
    'P1-05 renders the loading skeleton state',
  ],
  'TC-ST-04': [
    'mobile/test/features/pets/pet_screens_day18_test.dart',
    'P1-05 renders empty state and routes to P1-06',
  ],
  'TC-ST-05': [
    'mobile/test/features/rescue/rescue_home_screen_test.dart',
    'rescue home fails closed without fabricated cases',
  ],
  'TC-ST-06': [
    'mobile/test/features/vets/vet_screens_test.dart',
    'renders empty state when search has no results',
  ],
  'TC-ST-07': [
    'mobile/test/features/auth/login_screen_test.dart',
    'login success routes to Phase 1 Home at /pets',
  ],
  'TC-ST-08': [
    'mobile/test/features/auth/login_screen_test.dart',
    'keeps API error inline',
  ],
  'TC-ST-09': [
    'mobile/test/features/auth/register_screen_test.dart',
    'Register success routes to OTP with verification window',
  ],
  'TC-ST-10': [
    'mobile/test/features/auth/register_screen_test.dart',
    'Register API field error is inline and preserves input',
  ],
  'TC-ST-11': [
    'mobile/test/features/pets/pet_screens_day18_test.dart',
    'P1-06 edit mode pre-fills and updates the selected pet',
  ],
  'TC-ST-12': [
    'mobile/test/features/health/health_timeline_screen_test.dart',
    'keeps form draft and selected time after network failure',
  ],
  'TC-ST-13': [
    'mobile/test/features/rescue/rescue_create_provider_test.dart',
    'network failure retains the typed draft and exposes retryable error',
  ],
  'TC-ST-14': [
    'mobile/test/features/adoption/day55_adoption_request_chat_widget_states_test.dart',
    'request form exposes validation, unavailable and submitted states',
  ],
  'TC-ST-15': [
    'mobile/test/features/vets/day25_vet_feature_test.dart',
    'keeps permission and map-unavailable fallbacks recoverable',
  ],
  'TC-ST-16': [
    'mobile/test/features/rescue/day45_rescue_comment_feature_test.dart',
    'media upload exposes retry and preserves the comment draft',
  ],
  'TC-ST-17': [
    'mobile/test/features/auth/otp_screen_test.dart',
    'OTP expires after five minutes without calling verify API',
  ],
  'TC-ST-18': [
    'mobile/test/features/rescue/day45_rescue_comment_feature_test.dart',
    'failed send keeps text and reuses the same key for exact retry',
  ],
  'TC-ST-19': [
    'mobile/test/features/adoption/day55_adoption_request_chat_test.dart',
    'request retry reuses idempotency key and clears draft on success',
  ],
  'TC-ST-20': [
    'mobile/test/features/adoption/day54_adoption_ui_test.dart',
    'P2-09 empty state clears filters atomically',
  ],
  'TC-ST-21': [
    'mobile/test/features/adoption/day55_adoption_request_chat_provider_test.dart',
    'chat send retries same key and clears draft only after success',
  ],
  'TC-ST-22': [
    'mobile/test/features/rescue/day46_rescue_status_discussion_feature_test.dart',
    'status synchronization updates loaded home and map projections',
  ],
  'TC-ST-23': [
    'mobile/test/features/rescue/day44_rescue_map_feature_test.dart',
    'fake-map-unavailable',
  ],
  'TC-ST-24': [
    'mobile/test/features/notifications/notification_center_screen_test.dart',
    'P1-15 empty state follows ST-24 recovery actions',
  ],
};

const stateDeviceEvidence = {
  'TC-ST-01': [
    'output-evidence/day71/states/ST-01/offline-network-exact.png',
  ],
  'TC-ST-02': [
    'output-evidence/day71/states/ST-02/network-error-retry-exact.png',
    'output-evidence/day71/states/ST-02/network-reconnect-success-exact.png',
  ],
  'TC-ST-04': [
    'output-evidence/day71/states/ST-04/empty-first-pet-exact.png',
  ],
  'TC-ST-05': [
    'output-evidence/day71/states/ST-05/empty-nearby-rescue-exact.png',
  ],
  'TC-ST-07': [
    'output-evidence/day71/states/ST-07/login-success-exact.png',
  ],
  'TC-ST-08': [
    'output-evidence/day71/states/ST-08/login-failure-exact.png',
  ],
  'TC-ST-14': [
    'output-evidence/day70/day70-adoption-submit-success-exact.png',
  ],
  'TC-ST-15': [
    'output-evidence/day71/states/ST-15/location-permission-needed-exact.png',
  ],
  'TC-ST-23': [
    'output-evidence/day70/day70-rescue-map-fixed-exact.png',
  ],
};

const crossProofs = {
  'TC-X-001': [
    'output-evidence/day71/cross-cutting/TC-X-001/device-320dp-text2-proof.json',
  ],
  'TC-X-002': [
    'output-evidence/day71/cross-cutting/TC-X-002/talkback-manual-proof.json',
  ],
  'TC-X-003': [
    'output-evidence/day71/cross-cutting/TC-X-003/media-permission-retry-proof.json',
  ],
  'TC-X-004': [
    'output-evidence/day71/cross-cutting/TC-X-004/location-grant-revoke-proof.json',
  ],
  'TC-X-005': [
    'output-evidence/day71/cross-cutting/TC-X-005/offline-draft-process-restart-proof.json',
    'output-evidence/day71/cross-cutting/TC-X-005/process-restart-redis-session-metadata.json',
  ],
  'TC-X-006': [
    'output-evidence/day71/cross-cutting/TC-X-006/notification-device-proof.json',
  ],
  'TC-X-007': [
    'output-evidence/day71/cross-cutting/TC-X-007/authorization-boundary-proof.json',
  ],
  'TC-X-008': [
    'output-evidence/day71/cross-cutting/TC-X-008/background-resume-proof.json',
    'output-evidence/day71/cross-cutting/TC-X-008/five-tab-device-journey.json',
  ],
};

const baseGatesPass =
  fullGates.status === 'PASS' &&
  focusedMobile.status === 'PASS' &&
  focusedBackend.status === 'PASS' &&
  sourceFreeze.status === 'PASS';
const results = selector.selectedCases.map((selected) => {
  if (selected.tcId.startsWith('TC-X-')) {
    const proofPaths = crossProofs[selected.tcId] ?? [];
    const proofChecks = proofPaths.map((proofPath) => {
      const present = exists(proofPath);
      const proof = present ? readJson(proofPath) : null;
      const proofStatus =
        proof?.status ??
        (selected.tcId === 'TC-X-005' &&
        proofPath.endsWith('process-restart-redis-session-metadata.json')
          ? 'SUPPORTING'
          : null);
      return {
        path: proofPath,
        exists: present,
        status: proofStatus,
        ...(present ? { sha256: sha256(proofPath) } : {}),
      };
    });
    const proofPass = proofChecks.every(
      (proof) =>
        proof.exists &&
        (proof.status === 'PASS' || proof.status === 'SUPPORTING'),
    );
    return {
      ...selected,
      executionStatus: baseGatesPass && proofPass ? 'PASS' : 'FAIL',
      evidenceMode: 'AUTOMATED_PLUS_EXACT_ANDROID_DEVICE',
      automatedGates: {
        focusedMobile: focusedMobile.status,
        focusedBackend: focusedBackend.status,
        fullRegression: fullGates.status,
      },
      proofs: proofChecks,
      defectId: 'NONE',
      executedAt: new Date().toISOString(),
    };
  }

  const [companionPath, marker] = stateCompanions[selected.tcId] ?? [];
  const companionExists = Boolean(companionPath && exists(companionPath));
  const markerPresent =
    companionExists && readText(companionPath).includes(marker);
  const devicePaths = stateDeviceEvidence[selected.tcId] ?? [];
  const exactExpectation =
    selected.tcId === 'TC-ST-20'
      ? {
          expectedCta: 'Khám phá bé cần nhận nuôi',
          actualState: 'Chưa có hồ sơ phù hợp / Bỏ bộ lọc',
          expectedCtaPresentInProduction: readText(
            'mobile/lib/features/adoption/presentation/adoption_swipe_deck_screen.dart',
          ).includes('Khám phá bé cần nhận nuôi'),
        }
      : null;
  const productExpectationPass =
    exactExpectation === null || exactExpectation.expectedCtaPresentInProduction;
  const executionStatus =
    baseGatesPass && companionExists && markerPresent && productExpectationPass
      ? 'PASS'
      : 'FAIL';
  return {
    ...selected,
    executionStatus,
    evidenceMode:
      devicePaths.length > 0
        ? 'AUTOMATED_PLUS_EXACT_ANDROID_DEVICE'
        : 'DETERMINISTIC_AUTOMATED_FULL_REGRESSION',
    automatedCompanion: {
      path: companionPath,
      marker,
      exists: companionExists,
      markerPresent,
      fullRegressionStatus: fullGates.status,
    },
    deviceEvidence: devicePaths.map((devicePath) => ({
      path: devicePath,
      exists: exists(devicePath),
      ...(exists(devicePath) ? { sha256: sha256(devicePath) } : {}),
    })),
    ...(exactExpectation ? { exactExpectation } : {}),
    defectId: executionStatus === 'FAIL' ? 'D71-P1-001' : 'NONE',
    executedAt: new Date().toISOString(),
  };
});

const summary = {
  total: results.length,
  executed: results.filter((result) => result.executionStatus !== 'NOT_EXECUTED')
    .length,
  passed: results.filter((result) => result.executionStatus === 'PASS').length,
  failed: results.filter((result) => result.executionStatus === 'FAIL').length,
  notExecuted: results.filter(
    (result) => result.executionStatus === 'NOT_EXECUTED',
  ).length,
  P0: {
    total: results.filter((result) => result.priority === 'P0').length,
    failed: results.filter(
      (result) =>
        result.priority === 'P0' && result.executionStatus === 'FAIL',
    ).length,
  },
  P1: {
    total: results.filter((result) => result.priority === 'P1').length,
    failed: results.filter(
      (result) =>
        result.priority === 'P1' && result.executionStatus === 'FAIL',
    ).length,
  },
};
const status =
  summary.executed === 32 && summary.notExecuted === 0
    ? summary.failed === 0
      ? 'PASS'
      : 'COMPLETE_WITH_DEFECTS'
    : 'FAIL';
const execution = {
  schemaVersion: 1,
  day: 71,
  status,
  lane: 'TEST',
  exactApkSha256:
    '522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e',
  retryPolicy: 'No failed execution was retried into PASS.',
  firstExcludedHarnessAttempt:
    'output-evidence/day71/day71-focused-mobile-attempt1-classification.json',
  summary,
  results,
  generatedAt: new Date().toISOString(),
};
writeJson('output-evidence/day71/day71-execution-results.json', execution);

const defects =
  summary.failed === 0
    ? []
    : [
        {
          defectId: 'D71-P1-001',
          priority: 'P1',
          testcaseId: 'TC-ST-20',
          title:
            'Missing Empty My Adoption Requests state and discovery CTA',
          expected:
            'P2-09/P2-10 exposes ST-20 with CTA Khám phá bé cần nhận nuôi.',
          actual:
            'P2-09 only exposes deck-filter empty state Chưa có hồ sơ phù hợp with CTA Bỏ bộ lọc; no My Adoption Requests empty surface exists.',
          classification: 'PRODUCT_UI_STATE_GAP',
          day71Action:
            'Preserve FAIL; production source is denylisted in the Day 71 TEST lane.',
          nextOwner: 'Day 72 FIX/INTEGRATION',
          status: 'OPEN',
        },
      ];
writeJson('output-evidence/day71/day71-defect-list.json', {
  schemaVersion: 1,
  day: 71,
  status: defects.length === 0 ? 'NO_DEFECTS' : 'OPEN_DEFECTS',
  counts: {
    P0: defects.filter((defect) => defect.priority === 'P0').length,
    P1: defects.filter((defect) => defect.priority === 'P1').length,
  },
  defects,
  generatedAt: new Date().toISOString(),
});

const lcovPath = 'output-evidence/day71/day71-mobile-lcov.info';
const lcov = readText(lcovPath);
const found = [...lcov.matchAll(/^LF:(\d+)$/gmu)].reduce(
  (total, match) => total + Number(match[1]),
  0,
);
const hit = [...lcov.matchAll(/^LH:(\d+)$/gmu)].reduce(
  (total, match) => total + Number(match[1]),
  0,
);
writeJson('output-evidence/day71/day71-mobile-coverage-summary.json', {
  schemaVersion: 1,
  day: 71,
  status: fullGates.status,
  metric: 'line',
  linesFound: found,
  linesHit: hit,
  lineCoveragePercent: Number(((hit / found) * 100).toFixed(2)),
  artifact: lcovPath,
  artifactSha256: sha256(lcovPath),
  calculatedAt: new Date().toISOString(),
});

console.log(
  JSON.stringify(
    {
      status,
      summary,
      defectCount: defects.length,
      executionArtifact:
        'output-evidence/day71/day71-execution-results.json',
    },
    null,
    2,
  ),
);
if (summary.executed !== 32 || summary.notExecuted !== 0) {
  process.exitCode = 1;
}
