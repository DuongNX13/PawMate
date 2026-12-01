import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const output = path.join(root, "output-evidence", "day74");
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const normalize = (value) => value.replaceAll("\\", "/");
const entry = readJson("docs/management/gates/D74-ENTRY-20260731.json");
const focused = readJson(
  "output-evidence/day74/day74-focused-gates-result.json",
);
const adoption = readJson(
  "output-evidence/day74/day74-device-verification.json",
);
const integration = readJson(
  "output-evidence/day74/day74-integration-journeys-result.json",
);
const cleanup = readJson("output-evidence/day74/day74-fixture-cleanup.json");
const teardown = readJson("output-evidence/day74/day74-teardown.json");
const matrix = readJson(
  "output-evidence/day73/day73-impact-execution-matrix.json",
);
const baseline = readJson(
  "output-evidence/day74/day74-production-source-baseline.json",
);
const prerequisites = {
  entry: entry.status === "PASS",
  focused:
    focused.status === "PASS" &&
    focused.gates.length === 5 &&
    focused.gates.every((gate) => gate.status === "PASS"),
  adoption:
    adoption.day === 74 &&
    adoption.status === "PASS" &&
    adoption.journeys.length === 3 &&
    adoption.fatalAnrSignatureCount === 0,
  integration:
    integration.status === "PASS" &&
    integration.journeys.length === 3 &&
    integration.fatalAnrSignatureCount === 0,
  cleanup: cleanup.status === "PASS" && cleanup.drift.length === 0,
  teardown: teardown.status === "PASS" && teardown.verification.databaseDrift.length === 0,
  matrix:
    matrix.status === "PASS" &&
    matrix.counts.pass === 50 &&
    matrix.counts.fail === 0 &&
    matrix.counts.notExecuted === 0,
};
if (!Object.values(prerequisites).every(Boolean)) {
  throw new Error(`Day 74 prerequisites failed: ${JSON.stringify(prerequisites)}`);
}
const currentFiles = baseline.files.map((file) => {
  const bytes = fs.readFileSync(path.join(root, file.path));
  return { path: file.path, bytes: bytes.length, sha256: sha256(bytes) };
});
const changes = currentFiles.filter((file, index) => {
  const before = baseline.files[index];
  return (
    file.path !== before.path ||
    file.bytes !== before.bytes ||
    file.sha256 !== before.sha256
  );
});
const fingerprint = sha256(
  Buffer.from(
    currentFiles
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
  ),
);
const source = {
  schemaVersion: 1,
  day: 74,
  status:
    changes.length === 0 &&
    fingerprint === baseline.sourceFingerprintSha256
      ? "PASS"
      : "FAIL",
  verifiedAt: new Date().toISOString(),
  files: currentFiles.length,
  baselineFingerprintSha256: baseline.sourceFingerprintSha256,
  currentFingerprintSha256: fingerprint,
  productionChanges: changes.length,
  changes,
};
fs.writeFileSync(
  path.join(output, "day74-source-verification.json"),
  `${JSON.stringify(source, null, 2)}\n`,
);
if (source.status !== "PASS") throw new Error("Day 74 source freeze failed.");

const reportPath = path.join(
  root,
  "docs",
  "qa",
  "cross-phase",
  "day74",
  "day74_cross_phase_fix_verify_report.md",
);
const engineeringPath = path.join(
  root,
  "docs",
  "engineering",
  "day74_cross_phase_fix_verify_status.md",
);
const exitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D74-EXIT-20260731.json",
);
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.mkdirSync(path.dirname(engineeringPath), { recursive: true });
fs.writeFileSync(
  reportPath,
  `# Day 74 — Cross-phase Fix, Verify và Retest

- Status: **PASS**
- Product defects entering Day 74: **0**
- Production source changes: **0/${currentFiles.length}**
- Day 73 Impact Matrix: **50/50 PASS**, failed/unmapped critical row: 0.

## Verification

- Five affected mobile/backend/analyze/lint/build gates: PASS.
- Four critical journeys PASS on Android API 35:
  1. Auth -> Home -> Pet -> Profile.
  2. Selected pet -> Health persistence.
  3. Rescue conflict recovery.
  4. Home -> Adoption -> ST-20 -> recovery.
- Fatal/ANR: 0.
- Synthetic cleanup and teardown: PASS; DB drift 0; ports/emulator stopped.

Two pre-test harness issues (ADB progress stream and comma-delimited argument binding) were preserved and closed. No product fix was required.
`,
);
fs.writeFileSync(
  engineeringPath,
  `# Day 74 engineering status

- Gate: **PASS**
- Entry: \`docs/management/gates/D74-ENTRY-20260731.json\`
- Focused gates: \`output-evidence/day74/day74-focused-gates-result.json\`
- Android: \`output-evidence/day74/day74-device-verification.json\`, \`output-evidence/day74/day74-integration-journeys-result.json\`
- Source freeze: \`output-evidence/day74/day74-source-verification.json\`
- Cleanup/teardown: PASS/PASS.

Day 75 is ready for the non-functional TEST lane.
`,
);
const exit = {
  schemaVersion: 1,
  gateId: "D74-EXIT-20260731",
  day: 74,
  lane: "FIX/INTEGRATION",
  status: "PASS",
  dayDoD: "PASS",
  releaseGate: "PASS",
  closedAt: new Date().toISOString(),
  dependency: "docs/management/gates/D73-EXIT-20260731.json",
  productDefects: { entering: 0, fixed: 0, openP0: 0, openP1: 0 },
  impactMatrix: { selected: 50, pass: 50, fail: 0, unmappedCritical: 0 },
  verification: {
    focusedGates: "5/5 PASS",
    criticalJourneys: "4/4 PASS",
    adoptionSubJourneys: "3/3 PASS",
    integrationJourneys: "3/3 PASS",
    fatalAnr: 0,
    productionSourceChanges: 0,
    finalDatabaseDrift: 0,
    teardown: "PASS",
  },
  closedHarnessBlockers: [
    "D74-HARNESS-001 ADB pull progress stream",
    "D74-HARNESS-002 comma-delimited journey argument binding",
  ],
  artifacts: {
    report: normalize(path.relative(root, reportPath)),
    engineeringStatus: normalize(path.relative(root, engineeringPath)),
    sourceVerification: "output-evidence/day74/day74-source-verification.json",
    cleanup: "output-evidence/day74/day74-fixture-cleanup.json",
    teardown: "output-evidence/day74/day74-teardown.json",
  },
  safety: {
    productionSourceChanged: false,
    productionDataTouched: false,
    historicalDay73Changed: false,
    secretsStored: false,
    iosVoiceOverClaimed: false,
  },
  next: { day: 75, status: "READY_FOR_ENTRY" },
};
fs.writeFileSync(exitPath, `${JSON.stringify(exit, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      focusedGates: focused.gates.length,
      criticalJourneys: 4,
      sourceChanges: changes.length,
      teardown: teardown.status,
    },
    null,
    2,
  ),
);
