import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const sourcePath = path.join(
  root,
  "output-evidence",
  "day65",
  "day65-workbook-data.json",
);
const outputDirectory = path.join(root, "output-evidence", "day67");
const outputPath = path.join(outputDirectory, "day67-testcase-selector.json");
const workbookPath = path.join(
  root,
  "docs",
  "qa",
  "pawmate_android_test_cases_v1.xlsx",
);
const expectedWorkbookSha256 =
  "dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86";
const expectedApkSha256 =
  "5ad69d502538a935b325f6330b142cbd85f69d8d9fab62c755a5745a5a125c82";

const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const splitIds = (value) =>
  value
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean);

const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
const workbookSha256 = sha256(fs.readFileSync(workbookPath));
if (workbookSha256 !== expectedWorkbookSha256) {
  throw new Error(
    `Frozen Day 65 workbook drift: expected ${expectedWorkbookSha256}, got ${workbookSha256}`,
  );
}

const selected = source.testCases
  .filter((testcase) => testcase.phase === "Phase 1")
  .sort(
    (left, right) =>
      left.executionOrder - right.executionOrder ||
      left.tcId.localeCompare(right.tcId),
  );
const p0p1 = selected.filter(
  (testcase) => testcase.priority === "P0" || testcase.priority === "P1",
);
const screens = [
  ...new Set(selected.flatMap((testcase) => splitIds(testcase.screenIds))),
].sort();
const impacts = [
  ...new Set(selected.flatMap((testcase) => splitIds(testcase.impactIds))),
].sort();
const states = [
  ...new Set(selected.flatMap((testcase) => splitIds(testcase.stateIds))),
].sort();

const assertions = {
  selectedTestcases: selected.length === 49,
  mandatoryP0P1: p0p1.length === 48,
  screens: screens.length === 16,
  impacts: impacts.length === 22,
  includesP2CoverageCase: selected.some(
    (testcase) =>
      testcase.tcId === "TC-IMP-003-P" && testcase.priority === "P2",
  ),
  allInitiallyNotExecuted: selected.every(
    (testcase) => testcase.executionStatus === "NOT_EXECUTED",
  ),
};
const status = Object.values(assertions).every(Boolean) ? "PASS" : "FAIL";
const payload = {
  schemaVersion: 1,
  day: 67,
  status,
  generatedAt: new Date().toISOString(),
  selector: 'phase == "Phase 1"',
  rationale:
    "Run all 49 Phase 1 cases: 48 mandatory P0/P1 cases plus TC-IMP-003-P (P2) so Day 67 covers all 22 impacts.",
  immutableInputs: {
    workbook: "docs/qa/pawmate_android_test_cases_v1.xlsx",
    workbookSha256,
    dataset: "output-evidence/day65/day65-workbook-data.json",
    apk: "output-evidence/day66/pawmate-day66-android-test-debug.apk",
    apkSha256: expectedApkSha256,
    emulatorProfile: "PawMate_API_35 / API 35 / x86_64 / 1080x2400 / 420dpi",
  },
  counts: {
    selected: selected.length,
    p0: selected.filter((testcase) => testcase.priority === "P0").length,
    p1: selected.filter((testcase) => testcase.priority === "P1").length,
    p2: selected.filter((testcase) => testcase.priority === "P2").length,
    mandatoryP0P1: p0p1.length,
    screens: screens.length,
    impacts: impacts.length,
    states: states.length,
  },
  screens,
  impacts,
  states,
  assertions,
  testcases: selected.map((testcase) => ({
    tcId: testcase.tcId,
    executionOrder: testcase.executionOrder,
    priority: testcase.priority,
    module: testcase.module,
    title: testcase.title,
    screenIds: splitIds(testcase.screenIds),
    impactIds: splitIds(testcase.impactIds),
    stateIds: splitIds(testcase.stateIds),
    automationStatus: testcase.automationStatus,
    preconditions: testcase.preconditions,
    testDataIds: splitIds(testcase.testDataIds),
    testSteps: testcase.testSteps,
    expectedResult: testcase.expectedResult,
    cleanup: testcase.cleanup,
    executionStatus: "NOT_EXECUTED",
  })),
};

fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(payload, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status,
      counts: payload.counts,
      assertions,
      output: "output-evidence/day67/day67-testcase-selector.json",
    },
    null,
    2,
  ),
);
if (status !== "PASS") process.exitCode = 1;
