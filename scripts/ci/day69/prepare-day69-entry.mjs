import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day69");
const workbookPath = path.join(
  root,
  "docs",
  "qa",
  "pawmate_android_test_cases_v1.xlsx",
);
const datasetPath = path.join(
  root,
  "output-evidence",
  "day65",
  "day65-workbook-data.json",
);
const apkPath = path.join(
  root,
  "output-evidence",
  "day67",
  "pawmate-day67-blocker-fixed-android-test-debug.apk",
);
const day68ExitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D68-EXIT-20260730.json",
);
const day68LiveAuditPath = path.join(
  root,
  "output-evidence",
  "day68",
  "day68-live-closure-verification.json",
);
const day66SourceManifestPath = path.join(
  root,
  "output-evidence",
  "day66",
  "day66-mobile-source-manifest.json",
);
const selectorPath = path.join(
  outputDirectory,
  "day69-testcase-selector.json",
);
const sourceBaselinePath = path.join(
  outputDirectory,
  "day69-mobile-source-baseline.json",
);
const entryGatePath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D69-ENTRY-20260730.json",
);

const expectedWorkbookSha256 =
  "dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86";
const expectedApkSha256 =
  "522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e";
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const normalize = (value) => value.replaceAll("\\", "/");
const readJson = (absolutePath) =>
  JSON.parse(fs.readFileSync(absolutePath, "utf8").replace(/^\uFEFF/u, ""));
const splitIds = (value) =>
  value
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean);
const listFiles = (relativePath) => {
  const absolutePath = path.join(root, relativePath);
  const stat = fs.statSync(absolutePath);
  if (stat.isFile()) return [normalize(relativePath)];
  return fs
    .readdirSync(absolutePath, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(path.posix.join(normalize(relativePath), entry.name))
        : [path.posix.join(normalize(relativePath), entry.name)],
    );
};

const day68Exit = readJson(day68ExitPath);
if (day68Exit.releaseGate !== "PASS") {
  throw new Error("Day 68 release gate is not PASS.");
}
const day68LiveAudit = readJson(day68LiveAuditPath);
if (
  day68LiveAudit.status !== "PASS" ||
  day68LiveAudit.releaseGate !== "PASS"
) {
  throw new Error("Day 68 live closure audit is not PASS.");
}
const workbookBytes = fs.readFileSync(workbookPath);
const workbookSha256 = sha256(workbookBytes);
if (workbookSha256 !== expectedWorkbookSha256) {
  throw new Error(
    `Day 65 workbook drift: expected ${expectedWorkbookSha256}, got ${workbookSha256}`,
  );
}
const apkBytes = fs.readFileSync(apkPath);
const apkSha256 = sha256(apkBytes);
if (apkSha256 !== expectedApkSha256) {
  throw new Error(
    `Day 68 stable APK drift: expected ${expectedApkSha256}, got ${apkSha256}`,
  );
}

const datasetBytes = fs.readFileSync(datasetPath);
const datasetSha256 = sha256(datasetBytes);
const dataset = JSON.parse(datasetBytes.toString("utf8").replace(/^\uFEFF/u, ""));
const selected = dataset.testCases
  .filter((testcase) => testcase.phase === "Phase 2")
  .sort(
    (left, right) =>
      left.executionOrder - right.executionOrder ||
      left.tcId.localeCompare(right.tcId),
  );
const p0p1 = selected.filter(
  (testcase) => testcase.priority === "P0" || testcase.priority === "P1",
);
const referencedScreens = [
  ...new Set(selected.flatMap((testcase) => splitIds(testcase.screenIds))),
].sort();
const phase2Screens = referencedScreens.filter((screen) =>
  screen.startsWith("P2-"),
);
const crossPhaseScreens = referencedScreens.filter(
  (screen) => !screen.startsWith("P2-"),
);
const impacts = [
  ...new Set(selected.flatMap((testcase) => splitIds(testcase.impactIds))),
].sort();
const states = [
  ...new Set(selected.flatMap((testcase) => splitIds(testcase.stateIds))),
].sort();
const assertions = {
  day68Pass: day68Exit.releaseGate === "PASS",
  day68LiveAuditPass:
    day68LiveAudit.status === "PASS" &&
    day68LiveAudit.releaseGate === "PASS",
  selectedTestcases: selected.length === 63,
  mandatoryP0P1: p0p1.length === 62,
  p0: selected.filter((testcase) => testcase.priority === "P0").length === 36,
  p1: selected.filter((testcase) => testcase.priority === "P1").length === 26,
  p2: selected.filter((testcase) => testcase.priority === "P2").length === 1,
  phase2Screens: phase2Screens.length === 16,
  referencedScreens: referencedScreens.length === 18,
  crossPhaseScreens:
    JSON.stringify(crossPhaseScreens) === JSON.stringify(["P1-08", "P1-10"]),
  impacts: impacts.length === 28,
  states: states.length === 15,
  includesP2CoverageCase: selected.some(
    (testcase) =>
      testcase.tcId === "TC-IMP-050-P" && testcase.priority === "P2",
  ),
  allInitiallyNotExecuted: selected.every(
    (testcase) => testcase.executionStatus === "NOT_EXECUTED",
  ),
};
const selectorStatus = Object.values(assertions).every(Boolean)
  ? "PASS"
  : "FAIL";
if (selectorStatus !== "PASS") {
  throw new Error(`Day 69 selector assertions failed: ${JSON.stringify(assertions)}`);
}

const day66SourceManifest = readJson(day66SourceManifestPath);
const sourceFiles = [
  ...new Set(day66SourceManifest.sourceRoots.flatMap(listFiles)),
]
  .map((filePath) => {
    const bytes = fs.readFileSync(path.join(root, filePath));
    return { path: filePath, bytes: bytes.length, sha256: sha256(bytes) };
  })
  .sort((left, right) => left.path.localeCompare(right.path));
const sourceFingerprintSha256 = sha256(
  Buffer.from(
    sourceFiles
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
    "utf8",
  ),
);
const branch = execFileSync("git", ["branch", "--show-current"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const head = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const dirtyCount = execFileSync("git", ["status", "--short"], {
  cwd: root,
  encoding: "utf8",
})
  .split(/\r?\n/u)
  .filter(Boolean).length;
const generatedAt = new Date().toISOString();

const selector = {
  schemaVersion: 1,
  day: 69,
  status: selectorStatus,
  generatedAt,
  selector: 'phase == "Phase 2"',
  rationale:
    "Run all 63 Phase 2 cases: 62 mandatory P0/P1 cases plus TC-IMP-050-P (P2) to cover all 28 impacts. The 16 canonical P2 screens reference P1-08/P1-10 only for the Health-to-Vet cross-phase journey.",
  immutableInputs: {
    day68Exit: "docs/management/gates/D68-EXIT-20260730.json",
    day68LiveAudit:
      "output-evidence/day68/day68-live-closure-verification.json",
    workbook: "docs/qa/pawmate_android_test_cases_v1.xlsx",
    workbookBytes: workbookBytes.length,
    workbookSha256,
    dataset: "output-evidence/day65/day65-workbook-data.json",
    datasetBytes: datasetBytes.length,
    datasetSha256,
    apk: "output-evidence/day67/pawmate-day67-blocker-fixed-android-test-debug.apk",
    apkBytes: apkBytes.length,
    apkSha256,
    emulatorProfile:
      "PawMate_API_35 / API 35 / x86_64 / 1080x2400 / 420dpi",
  },
  counts: {
    selected: selected.length,
    p0: selected.filter((testcase) => testcase.priority === "P0").length,
    p1: selected.filter((testcase) => testcase.priority === "P1").length,
    p2: selected.filter((testcase) => testcase.priority === "P2").length,
    mandatoryP0P1: p0p1.length,
    phase2Screens: phase2Screens.length,
    referencedScreens: referencedScreens.length,
    crossPhaseScreens: crossPhaseScreens.length,
    impacts: impacts.length,
    states: states.length,
  },
  phase2Screens,
  crossPhaseScreens,
  referencedScreens,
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
    preconditions: testcase.preconditions.replaceAll(
      "Day 66 signed Android build",
      "Day 68 stable Android TEST build",
    ),
    testDataIds: splitIds(testcase.testDataIds),
    testSteps: testcase.testSteps.replaceAll(
      "Day 66 Android build",
      "Day 68 stable Android TEST build",
    ),
    expectedResult: testcase.expectedResult,
    cleanup: testcase.cleanup,
    executionStatus: "NOT_EXECUTED",
  })),
};
const sourceBaseline = {
  schemaVersion: 1,
  day: 69,
  status: "FROZEN",
  capturedAt: generatedAt,
  baseCommit: head,
  branch,
  dirtyCount,
  sourceRoots: day66SourceManifest.sourceRoots,
  sourceFileCount: sourceFiles.length,
  sourceFingerprintSha256,
  files: sourceFiles,
};
const entryGate = {
  schemaVersion: 1,
  gateId: "D69-ENTRY-20260730",
  day: 69,
  status: "PASS",
  openedAt: generatedAt,
  objective:
    "Execute Phase 2 Android emulator regression across 16 canonical screens and 28 impacts without fixing product defects during the TEST lane.",
  dependency: {
    path: "docs/management/gates/D68-EXIT-20260730.json",
    status: day68Exit.status,
    releaseGate: day68Exit.releaseGate,
    liveAudit: {
      path: "output-evidence/day68/day68-live-closure-verification.json",
      status: day68LiveAudit.status,
      releaseGate: day68LiveAudit.releaseGate,
    },
  },
  immutableInputs: selector.immutableInputs,
  selector: {
    path: "output-evidence/day69/day69-testcase-selector.json",
    status: selectorStatus,
    counts: selector.counts,
  },
  sourceBaseline: {
    path: "output-evidence/day69/day69-mobile-source-baseline.json",
    files: sourceFiles.length,
    sha256: sourceFingerprintSha256,
  },
  branch,
  head,
  dirtyBaselineEntries: dirtyCount,
  lanePolicy: {
    type: "TEST",
    productionSourceMutation: "DENIED",
    preserveFirstFailure: true,
    syntheticDataOnly: true,
    exactApkRequired: true,
    productionRescueFlagsRemainFalseFalse: true,
    iosVoiceOver: "G4C_OUT_OF_SCOPE",
  },
  stopConditions: [
    "Stop if the APK, workbook or dataset hash drifts.",
    "Stop if Day 68 release gate is not PASS.",
    "Record product defects without fixing them during Day 69.",
    "Do not claim a screen or impact without test/evidence traceability."
  ],
};

fs.mkdirSync(outputDirectory, { recursive: true });
fs.mkdirSync(path.dirname(entryGatePath), { recursive: true });
fs.writeFileSync(selectorPath, `${JSON.stringify(selector, null, 2)}\n`);
fs.writeFileSync(
  sourceBaselinePath,
  `${JSON.stringify(sourceBaseline, null, 2)}\n`,
);
fs.writeFileSync(entryGatePath, `${JSON.stringify(entryGate, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      selectorCounts: selector.counts,
      source: {
        files: sourceFiles.length,
        fingerprint: sourceFingerprintSha256,
      },
      inputs: selector.immutableInputs,
      output: [
        normalize(path.relative(root, selectorPath)),
        normalize(path.relative(root, sourceBaselinePath)),
        normalize(path.relative(root, entryGatePath)),
      ],
    },
    null,
    2,
  ),
);
