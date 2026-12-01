import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const originalResultPath = path.join(
  root,
  "output-evidence",
  "day67",
  "day67-execution-results.json",
);
const resultPath = path.join(
  root,
  "docs",
  "qa",
  "day67-phase1-execution-results.json",
);
const reportPath = path.join(
  root,
  "docs",
  "qa",
  "day67-phase1-blocker-closure-report.md",
);
const defectPath = path.join(root, "docs", "qa", "day67-defect-list.md");
const gatePath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D67-BLOCKER-CLOSURE-20260730.json",
);

const normalize = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const metadata = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Missing closure evidence: ${relativePath}`);
  }
  const bytes = fs.readFileSync(absolutePath);
  if (
    relativePath.endsWith(".png") &&
    bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
  ) {
    throw new Error(`Invalid PNG signature: ${relativePath}`);
  }
  return {
    path: normalize(relativePath),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};

const readJson = (relativePath) =>
  JSON.parse(
    fs
      .readFileSync(path.join(root, relativePath), "utf8")
      .replace(/^\uFEFF/u, ""),
  );
const originalBytes = fs.readFileSync(originalResultPath);
const original = JSON.parse(originalBytes.toString("utf8"));
const closureAt = new Date().toISOString();

const closureEvidencePaths = [
  "output-evidence/day67/p1-im009-targeted-regression-after-fix.raw.txt",
  "output-evidence/day67/pet-router-regression-after-blocker-fix.raw.txt",
  "output-evidence/day67/full-mobile-regression-after-blocker-fix.raw.txt",
  "output-evidence/day67/flutter-analyze-after-blocker-fix.raw.txt",
  "output-evidence/day67/android-build-after-blocker-fix.raw.txt",
  "output-evidence/day67/day21-device-p1-im009-env-corrected-rerun.raw.txt",
  "output-evidence/day67/day67-fixed-apk.json",
  "output-evidence/day67/day67-fixed-apk-blackbox-install.json",
  "output-evidence/day67/d67-p1-im009-blackbox-result.json",
  "output-evidence/day67/d67-fixed-blackbox-p1-05-pet-list.png",
  "output-evidence/day67/d67-fixed-blackbox-p1-06-from-p1-05.png",
  "output-evidence/day67/day67-blackbox-fixture-cleanup.json",
  "output-evidence/day67/day67-blocker-allowlist-verification.json",
  "output-evidence/day67/day67-blocker-closure-logcat-scan.json",
  "output-evidence/day67/day67-blocker-closure-teardown.json",
  "output-evidence/day67/full-mobile-coverage-after-blocker-fix-result.json",
  "output-evidence/day67/backend-npm-audit-after-blocker-fix-result.json",
  "output-evidence/day67/day67-blocker-closure-diff-check.json",
];
const closureEvidence = closureEvidencePaths.map(metadata);

const fixedTestcaseIds = new Set(["TC-IMP-009-P", "TC-IMP-P1IM009-N"]);
const testcases = original.testcases.map((testcase) => {
  if (!fixedTestcaseIds.has(testcase.tcId)) return testcase;
  return {
    ...testcase,
    status: "PASS",
    defectIds: [],
    evidence: closureEvidence,
    note:
      "PASS trong blocker-closure addendum: targeted/widget, router regression, full mobile, device integration và exact fixed-APK black-box đều xác minh P1-05 -> P1-06.",
    originalDay67Status: "FAIL",
    closedDefectId: "D67-P1-001",
  };
});

const countBy = (items, status) =>
  items.filter((item) => item.status === status).length;
const priority = Object.fromEntries(
  ["P0", "P1", "P2"].map((level) => {
    const items = testcases.filter((item) => item.priority === level);
    return [
      level,
      {
        total: items.length,
        pass: countBy(items, "PASS"),
        fail: countBy(items, "FAIL"),
      },
    ];
  }),
);
const impacts = original.impacts.map((impact) =>
  impact.impactId === "P1-IM-009" ? { ...impact, status: "PASS" } : impact,
);
const screens = original.screens.map((screen) =>
  screen.screenId === "P1-05"
    ? {
        ...screen,
        productionReachability: "PASS",
        defectIds: [],
        evidence: metadata(
          "output-evidence/day67/d67-fixed-blackbox-p1-05-pet-list.png",
        ),
        originalDay67ProductionReachability: "FAIL",
      }
    : screen,
);
const defects = original.defects.map((defect) =>
  defect.id === "D67-P1-001"
    ? {
        ...defect,
        status: "CLOSED",
        closedAt: closureAt,
        resolution:
          "Pet Detail CTA now uses context.go('/pets/list'). Added widget regression for Home-pushed Detail, device integration assertion for PetListScreen, rebuilt and installed the exact fixed APK, then black-box verified P1-05 and P1-06.",
        closureEvidence: closureEvidence.map((item) => item.path),
      }
    : defect,
);

const fixedApk = readJson("output-evidence/day67/day67-fixed-apk.json");
const blackbox = readJson(
  "output-evidence/day67/d67-p1-im009-blackbox-result.json",
);
const cleanup = readJson(
  "output-evidence/day67/day67-blackbox-fixture-cleanup.json",
);
const counts = {
  total: testcases.length,
  executed: testcases.length,
  pass: countBy(testcases, "PASS"),
  fail: countBy(testcases, "FAIL"),
  blocked: 0,
  notExecuted: 0,
  mandatoryP0P1Executed: testcases.filter(
    (item) => item.priority === "P0" || item.priority === "P1",
  ).length,
  priority,
  screensRendered: screens.filter((item) => item.rendered === "PASS").length,
  screensProductionReachable: screens.filter(
    (item) => item.productionReachability === "PASS",
  ).length,
  impactsPass: impacts.filter((item) => item.status === "PASS").length,
  impactsFail: impacts.filter((item) => item.status === "FAIL").length,
};

if (
  counts.total !== 49 ||
  counts.pass !== 49 ||
  counts.fail !== 0 ||
  counts.mandatoryP0P1Executed !== 48 ||
  counts.screensRendered !== 16 ||
  counts.screensProductionReachable !== 16 ||
  counts.impactsPass !== 22 ||
  counts.impactsFail !== 0 ||
  fixedApk.status !== "PASS" ||
  blackbox.status !== "PASS" ||
  cleanup.status !== "PASS"
) {
  throw new Error(`Closure assertions failed: ${JSON.stringify(counts)}`);
}

const result = {
  schemaVersion: 1,
  day: 67,
  recordType: "BLOCKER_CLOSURE_ADDENDUM",
  generatedAt: closureAt,
  status: "PASS_WITH_NONBLOCKING_P2_EXCEPTIONS",
  releaseGate: "PASS",
  originalExecution: {
    artifact: "output-evidence/day67/day67-execution-results.json",
    sha256: sha256(originalBytes),
    status: original.status,
    releaseGate: original.releaseGate,
    counts: original.counts,
    immutable: true,
  },
  authorization:
    "User explicitly requested resolution of the remaining Day 67 blocker after the original TEST-only run.",
  scope: {
    defectId: "D67-P1-001",
    allowedProductionFiles: [
      "mobile/lib/features/pets/presentation/pet_detail_screen.dart",
    ],
    allowedTestFiles: [
      "mobile/test/features/pets/pet_screens_day18_test.dart",
      "mobile/integration_test/day21_auth_home_pet_profile_gate_test.dart",
    ],
  },
  fixedApk,
  automation: {
    targetedPetWidget: "17/17 PASS",
    petRouterBundle: "59/59 PASS",
    fullMobile: "652 PASS + 1 intentional skip",
    fullMobileLineCoverage: "84.46% - threshold 80%",
    backendProductionDependencyAudit:
      "PASS - 722 dependencies; 0 vulnerabilities",
    flutterAnalyze: "PASS - 0 issues",
    androidDebugBuild: "PASS",
    deviceIntegration: "1/1 PASS after environment restoration",
    exactFixedApkBlackbox:
      "PASS - Pet Detail -> P1-05 -> P1-06 on installed APK",
    fixtureCleanup: "PASS - 1 synthetic pet removed; token not persisted",
    fatalAnrScan: "PASS - 0 signatures",
    teardown: "PASS - no device or listener on 3000/5432/6379",
    scopedDiffCheck:
      "PASS; pre-existing ledger line 378 trailing whitespace preserved",
  },
  counts,
  testcases,
  impacts,
  screens,
  defects,
  nonblockingExceptions: [
    "D67-P2-002 remains open: vet result-count/fallback consistency.",
    "D67-HARNESS-001 remains open: 320x568 golden hit-test warning; suites pass.",
    "Hosted iOS compile/render and VoiceOver remain G4C and are not claimed.",
    "Production Rescue flags remain false/false.",
  ],
  closureEvidence,
};

const testcaseRows = testcases
  .map(
    (item) =>
      `| ${item.tcId} | ${item.priority} | ${item.status} | ${item.closedDefectId ?? "-"} |`,
  )
  .join("\n");
const report = `# Day 67 - blocker closure addendum

- Original Day 67 TEST record: **${original.status} / ${original.releaseGate}** (immutable).
- Addendum status: **${result.status}**
- Effective Phase 1 Android release gate after blocker retest: **${result.releaseGate}**
- Closed blocker: **D67-P1-001**
- Fixed APK SHA-256: \`${fixedApk.sha256}\`

## Objective result

| Metric | Original run | After closure |
|---|---:|---:|
| Testcases | 47 PASS / 2 FAIL | 49 PASS / 0 FAIL |
| P0 | 26/26 | 26/26 |
| P1 | 20/22 | 22/22 |
| P2 testcase | 1/1 | 1/1 |
| Production-reachable screens | 15/16 | 16/16 |
| Impacts | 21/22 | 22/22 |

The original first-run artifacts were not edited. This addendum closes only the
post-run P1 navigation blocker that the user explicitly authorized.

## Fix and proof

- Production fix: Pet Detail CTA now navigates deterministically to
  \`/pets/list\` instead of conditionally popping the Home stack.
- Widget regression: 17/17 PASS, including the Home-pushed Detail scenario.
- Pet/router/auth bundle: 59/59 PASS.
- Full mobile regression: 652 PASS + 1 intentional baseline skip.
- Full mobile line coverage: 84.46% (threshold 80%).
- Backend production dependency audit: 722 dependencies, 0 vulnerabilities.
- Flutter analyze: 0 issues; Android debug APK build PASS.
- Device integration: 1/1 PASS with a direct \`PetListScreen\` assertion.
- Exact installed APK black-box: Pet Detail -> P1-05 -> P1-06 PASS.
- Synthetic fixture cleanup: PASS; no token persisted.
- Final fatal/ANR scan: 0 signatures; teardown left no emulator or listener on
  ports 3000/5432/6379.
- Scoped code/test/script diff check PASS. Ledger addendum has no trailing
  whitespace; the pre-existing dirty-baseline finding at ledger line 378 was
  preserved rather than silently rewritten.

## Final 49-case trace

| Testcase | Priority | Closure status | Closed defect |
|---|---|---|---|
${testcaseRows}

## Non-blocking residuals

- D67-P2-002: vet result-count/fallback consistency remains P2.
- D67-HARNESS-001: 320x568 hit-test warning remains harness maintenance; the
  visual and full regression suites pass.
- Hosted iOS compile/render and VoiceOver remain G4C.
- Production Rescue flags remain \`false/false\`.
`;

const defectRows = defects
  .map(
    (defect) =>
      `| ${defect.id} | ${defect.severity} | ${defect.status} | ${defect.title} |`,
  )
  .join("\n");
const defectReport = `# Day 67 - defect status after blocker closure

| ID | Severity | Status | Summary |
|---|---|---|---|
${defectRows}

## D67-P1-001 closure

The original failure remains preserved in
\`output-evidence/day67/day67-execution-results.json\`. The authorized closure
changed the Pet Detail CTA to deterministic \`/pets/list\` navigation and proved
it through widget, router, full-mobile, device-integration and exact installed
APK black-box checks.

## Residual scope

D67-P2-002 and D67-HARNESS-001 are non-blocking P2 items. D67-ENV-001 remains
closed; its first Redis-related failures are intentionally retained.
`;

const gate = {
  schemaVersion: 1,
  gateId: "D67-BLOCKER-CLOSURE-20260730",
  day: 67,
  recordType: "POST_EXECUTION_BLOCKER_CLOSURE_ADDENDUM",
  status: result.status,
  releaseGate: result.releaseGate,
  closedAt: closureAt,
  originalExitGate: {
    path: "docs/management/gates/D67-EXIT-20260730.json",
    status: "COMPLETE_WITH_PRODUCT_DEFECTS",
    releaseGate: "FAIL",
    immutable: true,
  },
  allowlist:
    "docs/management/gates/D67-BLOCKER-FIX-ALLOWLIST-20260730.json",
  closedDefects: ["D67-P1-001"],
  openBlockingDefects: [],
  openNonblockingDefects: ["D67-P2-002", "D67-HARNESS-001"],
  acceptance: {
    testcases: "49/49 PASS",
    mandatoryP0P1: "48/48 executed; 48/48 PASS",
    screens: "16/16 rendered and production-reachable",
    impacts: "22/22 PASS",
    targetedPetWidget: "17/17 PASS",
    petRouterBundle: "59/59 PASS",
    fullMobile: "652 PASS + 1 intentional skip",
    fullMobileLineCoverage: "84.46% - threshold 80%",
    backendProductionDependencyAudit:
      "PASS - 722 dependencies; 0 vulnerabilities",
    flutterAnalyze: "PASS",
    androidBuild: "PASS",
    deviceIntegration: "1/1 PASS",
    exactFixedApkBlackbox: "PASS",
    fixtureCleanup: "PASS",
    fatalAnrScan: "PASS - 0 signatures",
    teardown: "PASS - no device or listener on 3000/5432/6379",
    scopedDiffCheck:
      "PASS_WITH_KNOWN_BASELINE_EXCEPTION - ledger line 378",
  },
  fixedApk: {
    path: fixedApk.path,
    bytes: fixedApk.bytes,
    sha256: fixedApk.sha256,
    testOnly: true,
  },
  artifacts: {
    result: "docs/qa/day67-phase1-execution-results.json",
    report: "docs/qa/day67-phase1-blocker-closure-report.md",
    defects: "docs/qa/day67-defect-list.md",
    blackbox: "output-evidence/day67/d67-p1-im009-blackbox-result.json",
    cleanup: "output-evidence/day67/day67-blackbox-fixture-cleanup.json",
    allowlistVerification:
      "output-evidence/day67/day67-blocker-allowlist-verification.json",
    logcatScan:
      "output-evidence/day67/day67-blocker-closure-logcat-scan.json",
    teardown: "output-evidence/day67/day67-blocker-closure-teardown.json",
    manifest: "output-evidence/day67/day67-evidence-manifest.json",
    manifestValidation:
      "output-evidence/day67/day67-evidence-manifest-validation.json",
  },
  residualScope: {
    iosCompileRender: "G4C_OUT_OF_SCOPE",
    voiceOver: "G4C_OUT_OF_SCOPE",
    productionRescueFlags: "false/false",
  },
};

fs.mkdirSync(path.dirname(resultPath), { recursive: true });
fs.writeFileSync(resultPath, `${JSON.stringify(result, null, 2)}\n`);
fs.writeFileSync(reportPath, report);
fs.writeFileSync(defectPath, defectReport);
fs.writeFileSync(gatePath, `${JSON.stringify(gate, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: result.status,
      releaseGate: result.releaseGate,
      counts,
      originalResultSha256: result.originalExecution.sha256,
      result: normalize(path.relative(root, resultPath)),
      report: normalize(path.relative(root, reportPath)),
      defects: normalize(path.relative(root, defectPath)),
      gate: normalize(path.relative(root, gatePath)),
    },
    null,
    2,
  ),
);
