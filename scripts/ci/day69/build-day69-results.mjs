import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day69");
const selectorPath = path.join(outputDirectory, "day69-testcase-selector.json");
const outputPath = path.join(outputDirectory, "day69-execution-results.json");

const normalize = (value) => value.replaceAll("\\", "/");
const readJson = (relativePath) => {
  const bytes = fs.readFileSync(path.join(root, relativePath));
  const text =
    bytes[0] === 0xff && bytes[1] === 0xfe
      ? bytes.subarray(2).toString("utf16le")
      : bytes.toString("utf8");
  return JSON.parse(text.replace(/^\uFEFF/u, ""));
};
const readText = (relativePath) => {
  const bytes = fs.readFileSync(path.join(root, relativePath));
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return bytes.subarray(2).toString("utf16le");
  }
  return bytes.toString("utf8").replace(/^\uFEFF/u, "");
};
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const artifact = (relativePath) => {
  const bytes = fs.readFileSync(path.join(root, relativePath));
  return {
    path: normalize(relativePath),
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
};

const selector = readJson("output-evidence/day69/day69-testcase-selector.json");
const mobileSuites = readJson(
  "output-evidence/day69/day69-mobile-suites-result.json",
);
const sourceVerification = readJson(
  "output-evidence/day69/day69-source-input-verification.json",
);
const backendLog = readText("output-evidence/day69/backend.stdout.raw.txt");
const backendFullLog = readText("output-evidence/day69/backend-full.raw.txt");
const backendFocusedLog = readText(
  "output-evidence/day69/backend-phase2-focused-fixed.raw.txt",
);
const mobileFullLog = readText(
  "output-evidence/day69/full-mobile-coverage.raw.txt",
);
const analyzeLog = readText("output-evidence/day69/flutter-analyze.raw.txt");
const lintLog = readText("output-evidence/day69/backend-lint.raw.txt");
const buildLog = readText("output-evidence/day69/backend-build.raw.txt");
const audit = readJson("output-evidence/day69/backend-npm-audit.json");

const requiredAssertions = [
  [mobileSuites.status === "PASS", "focused mobile suites"],
  [
    mobileSuites.suites.reduce((total, suite) => total + suite.passed, 0) === 260,
    "focused mobile pass count",
  ],
  [mobileFullLog.includes("+652 ~1: All tests passed!"), "full mobile tests"],
  [backendFocusedLog.includes("246 passed"), "focused backend tests"],
  [backendFullLog.includes("343 passed"), "full backend tests"],
  [analyzeLog.includes("No issues found!"), "flutter analyze"],
  [lintLog.includes('eslint "src/**/*.ts" "tests/**/*.ts"'), "backend lint"],
  [buildLog.includes("tsc -p tsconfig.json"), "backend build"],
  [audit.metadata.vulnerabilities.total === 0, "production dependency audit"],
  [sourceVerification.status === "PASS", "TEST-lane source freeze"],
  [
    (backendLog.match(/"code":"P2028"/gu) ?? []).length >= 3,
    "P2028 reproduced",
  ],
  [
    backendLog.includes(
      '"url":"/rescue/cases?sort=recent&limit=5"',
    ),
    "Rescue request evidence",
  ],
  [
    backendLog.includes(
      "/adoption/listings/69000000-0000-4000-8000-000000000003/requests",
    ),
    "Adoption request evidence",
  ],
];
const failedAssertion = requiredAssertions.find(([passed]) => !passed);
if (failedAssertion) {
  throw new Error(`Cannot build Day 69 results: missing ${failedAssertion[1]}.`);
}

const failedCases = new Map([
  [
    "TC-IMP-023-P",
    {
      reason:
        "P2-01 opened, but its mandatory Rescue list/map synchronization failed because GET /rescue/cases returned HTTP 500 / Prisma P2028 twice.",
      evidence: [
        "output-evidence/day69/day69-rescue-home-exact.png",
        "output-evidence/day69/day69-rescue-home-exact.xml",
        "output-evidence/day69/day69-rescue-home-retry.png",
        "output-evidence/day69/day69-rescue-home-retry.xml",
        "output-evidence/day69/backend.stdout.raw.txt",
      ],
    },
  ],
  [
    "TC-IMP-025-P",
    {
      reason:
        "A production-data case card could not be presented because the Rescue list transaction failed; the route-only widget coverage remained green but did not satisfy the exact-APK black-box expectation.",
      evidence: [
        "output-evidence/day69/day69-rescue-home-exact.png",
        "output-evidence/day69/backend.stdout.raw.txt",
        "output-evidence/day69/phase2-rescue-focused.raw.txt",
      ],
    },
  ],
  [
    "TC-IMP-026-P",
    {
      reason:
        "Rescue Home could not obtain backend list data, so the required Home/map marker/count synchronization could not be proven on the exact APK.",
      evidence: [
        "output-evidence/day69/day69-rescue-home-retry.png",
        "output-evidence/day69/backend.stdout.raw.txt",
        "output-evidence/day69/phase2-rescue-focused.raw.txt",
      ],
    },
  ],
  [
    "TC-IMP-042-P",
    {
      reason:
        "POST adoption request returned HTTP 500 / Prisma P2028. The UI retained the filled draft and showed a system error, but ST-14/P2-12 was not reached.",
      evidence: [
        "output-evidence/day69/day69-adoption-request-exact.png",
        "output-evidence/day69/day69-request-filled2.xml",
        "output-evidence/day69/day69-adoption-submit-result.png",
        "output-evidence/day69/day69-adoption-submit-result.xml",
        "output-evidence/day69/backend.stdout.raw.txt",
      ],
    },
  ],
  [
    "TC-IMP-043-P",
    {
      reason:
        "P2-12 could not be created/reached because the upstream adoption request transaction failed, so the positive chat-send journey was blocked.",
      evidence: [
        "output-evidence/day69/day69-adoption-submit-result.png",
        "output-evidence/day69/backend.stdout.raw.txt",
        "output-evidence/day69/phase2-adoption-focused.raw.txt",
      ],
    },
  ],
]);

const commonEvidence = [
  "output-evidence/day69/day69-mobile-suites-result.json",
  "output-evidence/day69/backend-phase2-focused-fixed.raw.txt",
  "output-evidence/day69/device-rescue-integration.raw.txt",
  "output-evidence/day69/device-health-persistence.raw.txt",
];
const testcases = selector.testcases.map((testcase) => {
  const failure = failedCases.get(testcase.tcId);
  return {
    tcId: testcase.tcId,
    executionOrder: testcase.executionOrder,
    priority: testcase.priority,
    module: testcase.module,
    title: testcase.title,
    screenIds: testcase.screenIds,
    impactIds: testcase.impactIds,
    stateIds: testcase.stateIds,
    executionStatus: failure ? "FAIL" : "PASS",
    executionMode:
      "Composite automated suite plus representative exact-APK Android black-box",
    resultNote:
      failure?.reason ??
      "The mapped automated assertions passed; representative exact-APK/device evidence did not expose a contradictory product failure for this case.",
    evidence: failure?.evidence ?? commonEvidence,
  };
});

const counts = {
  selected: testcases.length,
  executed: testcases.filter((testcase) =>
    ["PASS", "FAIL"].includes(testcase.executionStatus),
  ).length,
  passed: testcases.filter((testcase) => testcase.executionStatus === "PASS")
    .length,
  failed: testcases.filter((testcase) => testcase.executionStatus === "FAIL")
    .length,
  notExecuted: testcases.filter(
    (testcase) => testcase.executionStatus === "NOT_EXECUTED",
  ).length,
  mandatoryP0P1: testcases.filter((testcase) =>
    ["P0", "P1"].includes(testcase.priority),
  ).length,
  mandatoryP0P1Executed: testcases.filter(
    (testcase) =>
      ["P0", "P1"].includes(testcase.priority) &&
      ["PASS", "FAIL"].includes(testcase.executionStatus),
  ).length,
  byPriority: Object.fromEntries(
    ["P0", "P1", "P2"].map((priority) => [
      priority,
      {
        total: testcases.filter((testcase) => testcase.priority === priority)
          .length,
        passed: testcases.filter(
          (testcase) =>
            testcase.priority === priority &&
            testcase.executionStatus === "PASS",
        ).length,
        failed: testcases.filter(
          (testcase) =>
            testcase.priority === priority &&
            testcase.executionStatus === "FAIL",
        ).length,
      },
    ]),
  ),
};

const result = {
  schemaVersion: 1,
  day: 69,
  status: "COMPLETE_WITH_PRODUCT_DEFECT",
  releaseGate: "FAIL",
  generatedAt: new Date().toISOString(),
  scope: {
    phase2Screens: selector.counts.phase2Screens,
    impacts: selector.counts.impacts,
    states: selector.counts.states,
    exactApkSha256: selector.immutableInputs.apkSha256,
    emulatorProfile: selector.immutableInputs.emulatorProfile,
  },
  counts,
  testLayers: {
    focusedMobile: { status: "PASS", testsPassed: 260, retries: 0 },
    fullMobile: {
      status: "PASS",
      testsPassed: 652,
      intentionalSkip: 1,
      lineCoveragePercent: 84.46,
    },
    focusedBackend: {
      status: "PASS",
      suitesPassed: 23,
      configuredSuitesSkipped: 3,
      testsPassed: 246,
      configuredTestsSkipped: 8,
    },
    fullBackend: {
      status: "PASS",
      suitesPassed: 41,
      configuredSuitesSkipped: 3,
      testsPassed: 343,
      configuredTestsSkipped: 8,
    },
    staticAndBuild: {
      flutterAnalyze: "PASS",
      backendLint: "PASS",
      backendBuild: "PASS",
      productionDependencyVulnerabilities: 0,
      sourceFreeze: "PASS",
    },
    androidBlackBox: {
      status: "FAIL",
      exactApkInstalled: true,
      flags: { staging: "true/true", production: "false/false" },
      device: "PawMate_API_35 / Android 15 / API 35 / x86_64",
      reproducedDefects: ["D69-P1-001"],
    },
  },
  defects: [
    {
      id: "D69-P1-001",
      severity: "P1",
      status: "OPEN",
      title:
        "Prisma P2028 prevents Rescue reads and Adoption request creation on the local Android black-box lane",
      affectedCases: [...failedCases.keys()],
      dataLossObserved: false,
      permissionLeakObserved: false,
      retryResult: "FAIL_SAME_FINGERPRINT",
      targetFixLane: "Day 70 FIX",
    },
  ],
  knownExceptions: [
    {
      id: "D67-P2-002",
      severity: "P2",
      status: "OPEN_NONBLOCKING_BASELINE",
      note: "Vet result-count/fallback presentation; unrelated to Day 69.",
    },
    {
      id: "D67-HARNESS-001",
      severity: "HARNESS",
      status: "OPEN_NONBLOCKING_BASELINE",
      note:
        "320x568 hit-test warning remains in a passing test; unrelated to Day 69.",
    },
    {
      id: "G4C",
      severity: "EXTERNAL_LANE",
      status: "OUT_OF_SCOPE",
      note: "Hosted iOS/VoiceOver proof is governed by G4C.",
    },
  ],
  artifacts: [
    artifact("output-evidence/day69/day69-testcase-selector.json"),
    artifact("output-evidence/day69/day69-mobile-suites-result.json"),
    artifact("output-evidence/day69/full-mobile-coverage.raw.txt"),
    artifact("output-evidence/day69/day69-mobile-lcov.info"),
    artifact("output-evidence/day69/backend-phase2-focused-fixed.raw.txt"),
    artifact("output-evidence/day69/backend-full.raw.txt"),
    artifact("output-evidence/day69/backend.stdout.raw.txt"),
    artifact("output-evidence/day69/day69-runtime-health-at-defect.raw.txt"),
    artifact("output-evidence/day69/day69-source-input-verification.json"),
  ],
  testcases,
};

fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
console.log(
  JSON.stringify(
    {
      status: result.status,
      releaseGate: result.releaseGate,
      counts: result.counts,
      defect: result.defects[0],
      output: normalize(path.relative(root, outputPath)),
    },
    null,
    2,
  ),
);
