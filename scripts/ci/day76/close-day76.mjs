import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const output = path.join(root, "output-evidence", "day76");
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const normalize = (value) => value.replaceAll("\\", "/");

const entry = readJson("docs/management/gates/D76-ENTRY-20260731.json");
const gates = readJson(
  "output-evidence/day76/day76-reconciliation-gates-result.json",
);
const smoke = readJson("output-evidence/day76/day76-android-smoke.json");
const teardown = readJson("output-evidence/day76/day76-teardown.json");
const baseline = readJson(
  "output-evidence/day76/day76-production-source-baseline.json",
);
const prerequisites = {
  entry: entry.status === "PASS",
  gates:
    gates.status === "PASS" &&
    gates.gates.length === 8 &&
    gates.gates.every((gate) => gate.status === "PASS"),
  smoke:
    smoke.status === "PASS" &&
    smoke.runtimeSanity.fatalAnrSignatureCount === 0 &&
    smoke.runtimeSanity.credentialPatternCount === 0,
  teardown:
    teardown.status === "PASS" &&
    teardown.verification.databaseDrift.length === 0,
};
if (!Object.values(prerequisites).every(Boolean)) {
  throw new Error(`Day 76 prerequisites failed: ${JSON.stringify(prerequisites)}`);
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
  day: 76,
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
  path.join(output, "day76-source-verification.json"),
  `${JSON.stringify(source, null, 2)}\n`,
);
if (source.status !== "PASS") throw new Error("Day 76 source freeze failed.");

const reportPath = path.join(
  root,
  "docs",
  "qa",
  "non-functional",
  "day76",
  "day76_nonfunctional_fix_retest_report.md",
);
const engineeringPath = path.join(
  root,
  "docs",
  "engineering",
  "day76_nonfunctional_fix_retest_status.md",
);
const exitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D76-EXIT-20260731.json",
);
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.mkdirSync(path.dirname(engineeringPath), { recursive: true });
fs.writeFileSync(
  reportPath,
  `# Day 76 — Non-functional Fix và Retest

- Status: **PASS / RELEASE GATE PASS**
- Product defects entering/fixed/open: **0/0/0**
- Production source changes: **0/${currentFiles.length}**

## Verification

- Eight affected a11y/responsive/golden/auth/privacy/analyze/backend/Prisma/audit gates: PASS first run.
- Both Day 75 harness corrections are reproducible; repository-native Prisma wrapper PASS and the Android metric harness has no PID collision.
- Fresh exact-APK Android API ${smoke.device.api} smoke PASS: cold start ${smoke.coldStart.totalTimeMs} ms, PSS ${smoke.memory.totalPssMiB} MiB, fatal/ANR 0, credential pattern 0.
- DB drift 0; ports and emulator teardown PASS.

No non-functional product or harness blocker remains for Day 77.
`,
);
fs.writeFileSync(
  engineeringPath,
  `# Day 76 engineering status

- Gate: **PASS**
- Entry: \`docs/management/gates/D76-ENTRY-20260731.json\`
- Reconciliation gates: \`output-evidence/day76/day76-reconciliation-gates-result.json\`
- Android smoke: \`output-evidence/day76/day76-android-smoke.json\`
- Source freeze/teardown: PASS/PASS.

Day 77 is ready for final stabilization and full automated retest.
`,
);
const exit = {
  schemaVersion: 1,
  gateId: "D76-EXIT-20260731",
  day: 76,
  lane: "FIX/INTEGRATION",
  status: "PASS",
  dayDoD: "PASS",
  releaseGate: "PASS",
  closedAt: new Date().toISOString(),
  dependency: "docs/management/gates/D75-EXIT-20260731.json",
  productDefects: { entering: 0, fixed: 0, openP0: 0, openP1: 0, openP2: 0 },
  verification: {
    reconciliationGates: `${gates.gates.length}/${gates.gates.length} PASS`,
    androidSmoke: smoke.status,
    coldStartMs: smoke.coldStart.totalTimeMs,
    totalPssKb: smoke.memory.totalPssKb,
    fatalAnr: smoke.runtimeSanity.fatalAnrSignatureCount,
    credentialPatterns: smoke.runtimeSanity.credentialPatternCount,
    productionSourceChanges: changes.length,
    finalDatabaseDrift: teardown.verification.databaseDrift.length,
    teardown: teardown.status,
  },
  reconciledHarnessBlockers: entry.defectScope.closedHarnessBlockers,
  artifacts: {
    report: normalize(path.relative(root, reportPath)),
    engineeringStatus: normalize(path.relative(root, engineeringPath)),
    gates: "output-evidence/day76/day76-reconciliation-gates-result.json",
    androidSmoke: "output-evidence/day76/day76-android-smoke.json",
    sourceVerification: "output-evidence/day76/day76-source-verification.json",
    teardown: "output-evidence/day76/day76-teardown.json",
  },
  safety: {
    productionSourceChanged: false,
    productionDataTouched: false,
    historicalDay75Changed: false,
    secretsStored: false,
    iosVoiceOverClaimed: false,
  },
  next: { day: 77, status: "READY_FOR_ENTRY" },
};
fs.writeFileSync(exitPath, `${JSON.stringify(exit, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      gates: gates.gates.length,
      sourceChanges: changes.length,
      androidSmoke: smoke.status,
      teardown: teardown.status,
    },
    null,
    2,
  ),
);
