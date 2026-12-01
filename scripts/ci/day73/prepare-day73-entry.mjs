import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day73");
const gatePath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D73-ENTRY-20260731.json",
);
const selectorPath = path.join(outputDirectory, "day73-impact-selector.json");
const baselinePath = path.join(
  outputDirectory,
  "day73-production-source-baseline.json",
);
const day72ExitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D72-EXIT-20260731.json",
);
const day65ExitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D65-EXIT-20260730.json",
);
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
const sourceManifestPath = path.join(
  root,
  "output-evidence",
  "day66",
  "day66-mobile-source-manifest.json",
);

const normalize = (value) => value.replaceAll("\\", "/");
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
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

const day72Exit = readJson(day72ExitPath);
if (
  day72Exit.status !== "PASS" ||
  day72Exit.dayDoD !== "PASS" ||
  day72Exit.releaseGate !== "PASS" ||
  day72Exit.openDefects?.P0 !== 0 ||
  day72Exit.openDefects?.P1 !== 0
) {
  throw new Error("Day 72 is not a clean PASS dependency for Day 73.");
}
const exactApkPath = path.join(root, day72Exit.exactBuild.path);
const exactApkBytes = fs.readFileSync(exactApkPath);
const exactApkSha256 = sha256(exactApkBytes);
if (
  exactApkBytes.length !== day72Exit.exactBuild.bytes ||
  exactApkSha256 !== day72Exit.exactBuild.sha256
) {
  throw new Error("The exact Day 72 APK drifted from D72-EXIT.");
}

const day65Exit = readJson(day65ExitPath);
if (day65Exit.status !== "PASS") {
  throw new Error("Day 65 testcase freeze is not PASS.");
}
const workbookBytes = fs.readFileSync(workbookPath);
const workbookSha256 = sha256(workbookBytes);
if (workbookSha256 !== day65Exit.artifacts.workbookSha256) {
  throw new Error("The Day 65 workbook hash drifted.");
}
const datasetBytes = fs.readFileSync(datasetPath);
const dataset = JSON.parse(
  datasetBytes.toString("utf8").replace(/^\uFEFF/u, ""),
);
const selected = dataset.testCases
  .filter((testcase) => /^TC-IMP-\d{3}-P$/u.test(testcase.tcId))
  .sort(
    (left, right) =>
      left.executionOrder - right.executionOrder ||
      left.tcId.localeCompare(right.tcId),
  );
const impactIds = [
  ...new Set(selected.flatMap((testcase) => splitIds(testcase.impactIds))),
].sort();
const assertions = {
  exactPositiveImpactRows: selected.length === 50,
  exactImpactIds: impactIds.length === 50,
  p0: selected.filter((testcase) => testcase.priority === "P0").length === 31,
  p1: selected.filter((testcase) => testcase.priority === "P1").length === 17,
  p2: selected.filter((testcase) => testcase.priority === "P2").length === 2,
  phase1: selected.filter((testcase) => testcase.phase === "Phase 1").length === 22,
  phase2: selected.filter((testcase) => testcase.phase === "Phase 2").length === 28,
  allInitiallyNotExecuted: selected.every(
    (testcase) => testcase.executionStatus === "NOT_EXECUTED",
  ),
  allHaveSingleImpact: selected.every(
    (testcase) => splitIds(testcase.impactIds).length === 1,
  ),
};
if (!Object.values(assertions).every(Boolean)) {
  throw new Error(
    `Day 73 selector assertions failed: ${JSON.stringify(assertions)}`,
  );
}

const sourceManifest = readJson(sourceManifestPath);
const sourceFiles = [
  ...new Set(sourceManifest.sourceRoots.flatMap(listFiles)),
]
  .map((filePath) => {
    const bytes = fs.readFileSync(path.join(root, filePath));
    return {
      path: filePath,
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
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
const openedAt = fs.existsSync(gatePath)
  ? readJson(gatePath).openedAt
  : new Date().toISOString();

const selector = {
  schemaVersion: 1,
  day: 73,
  status: "FROZEN",
  frozenAt: openedAt,
  selector: "TC-IMP-###-P",
  purpose:
    "One canonical executable row per frozen Impact ID; all P0/P1 impacts and both representative P2 impacts are included.",
  immutableInputs: {
    day65Workbook: normalize(path.relative(root, workbookPath)),
    workbookBytes: workbookBytes.length,
    workbookSha256,
    dataset: normalize(path.relative(root, datasetPath)),
    datasetBytes: datasetBytes.length,
    datasetSha256: sha256(datasetBytes),
    exactDay72Apk: normalize(path.relative(root, exactApkPath)),
    exactDay72ApkBytes: exactApkBytes.length,
    exactDay72ApkSha256: exactApkSha256,
  },
  counts: {
    selected: selected.length,
    impactIds: impactIds.length,
    p0: 31,
    p1: 17,
    p2: 2,
    phase1: 22,
    phase2: 28,
  },
  assertions,
  impactIds,
  rows: selected.map((testcase) => ({
    testcaseId: testcase.tcId,
    impactId: splitIds(testcase.impactIds)[0],
    priority: testcase.priority,
    phase: testcase.phase,
    module: testcase.module,
    screenIds: splitIds(testcase.screenIds),
    stateIds: splitIds(testcase.stateIds),
    title: testcase.title,
    expectedResult: testcase.expectedResult,
    executionStatus: "NOT_EXECUTED",
  })),
};
const baseline = {
  schemaVersion: 1,
  day: 73,
  status: "FROZEN",
  capturedAt: openedAt,
  branch,
  head,
  sourceRoots: sourceManifest.sourceRoots,
  sourceFileCount: sourceFiles.length,
  sourceFingerprintSha256,
  files: sourceFiles,
};
const gate = {
  schemaVersion: 1,
  gateId: "D73-ENTRY-20260731",
  day: 73,
  lane: "TEST",
  status: "PASS",
  openedAt,
  objective:
    "Execute cross-phase integration regression for all 50 frozen Impact IDs on the stable Day 72 Android baseline.",
  dependency: {
    path: normalize(path.relative(root, day72ExitPath)),
    status: day72Exit.status,
    dayDoD: day72Exit.dayDoD,
    releaseGate: day72Exit.releaseGate,
    openP0: day72Exit.openDefects.P0,
    openP1: day72Exit.openDefects.P1,
  },
  immutableInputs: selector.immutableInputs,
  selector: {
    path: normalize(path.relative(root, selectorPath)),
    status: selector.status,
    counts: selector.counts,
  },
  sourceBaseline: {
    path: normalize(path.relative(root, baselinePath)),
    files: sourceFiles.length,
    sha256: sourceFingerprintSha256,
  },
  allowlist: [
    "scripts/ci/day73/**",
    "scripts/ci/final-cycle/**",
    "output-evidence/day73/**",
    "docs/qa/cross-phase/day73/**",
    "docs/engineering/day73_cross_phase_regression_status.md",
    "docs/management/gates/D73-*.json",
    "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  ],
  denylist: [
    "mobile/lib/**",
    "backend/src/**",
    "backend/prisma/**",
    "mobile/pubspec.lock",
    "backend/package-lock.json",
    "docs/qa/pawmate_android_test_cases_v1.xlsx",
    "output-evidence/day65/**",
    "output-evidence/day66/**",
    "output-evidence/day67/**",
    "output-evidence/day68/**",
    "output-evidence/day69/**",
    "output-evidence/day70/**",
    "output-evidence/day71/**",
    "output-evidence/day72/**",
  ],
  stopConditions: [
    "Stop if Day 72, the workbook, dataset or exact APK hash drifts.",
    "Stop on any production-source mutation during the Day 73 TEST lane.",
    "Preserve the first failing gate and record every P0/P1 blocker.",
    "Do not open Day 74 until all 50 Impact IDs have an execution result.",
  ],
  branch,
  head,
  iosVoiceOver: "G4C_OUT_OF_SCOPE",
};

fs.mkdirSync(outputDirectory, { recursive: true });
fs.mkdirSync(path.dirname(gatePath), { recursive: true });
fs.writeFileSync(selectorPath, `${JSON.stringify(selector, null, 2)}\n`);
fs.writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`);
fs.writeFileSync(gatePath, `${JSON.stringify(gate, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      gate: normalize(path.relative(root, gatePath)),
      selector: selector.counts,
      source: {
        files: sourceFiles.length,
        sha256: sourceFingerprintSha256,
      },
      exactApk: {
        bytes: exactApkBytes.length,
        sha256: exactApkSha256,
      },
    },
    null,
    2,
  ),
);
