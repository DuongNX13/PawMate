import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const output = path.join(root, "output-evidence", "day75");
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const normalize = (value) => value.replaceAll("\\", "/");

const entry = readJson("docs/management/gates/D75-ENTRY-20260731.json");
const gates = readJson(
  "output-evidence/day75/day75-nonfunctional-gates-result.json",
);
const prismaRemediation = readJson(
  "output-evidence/day75/day75-prisma-remediation.json",
);
const device = readJson("output-evidence/day75/day75-device-metrics.json");
const teardown = readJson("output-evidence/day75/day75-teardown.json");
const baseline = readJson(
  "output-evidence/day75/day75-production-source-baseline.json",
);
const prerequisites = {
  entry: entry.status === "PASS",
  gates:
    gates.gates.length === 10 &&
    gates.gates.filter((gate) => gate.status === "PASS").length === 9 &&
    gates.failedGateIds.length === 1 &&
    gates.failedGateIds[0] === "prisma-validate" &&
    prismaRemediation.status === "PASS" &&
    prismaRemediation.issueId === "D75-HARNESS-001",
  device:
    device.status === "PASS" &&
    device.coldStarts.samples.length === entry.thresholds.coldStartSamples &&
    device.runtimeSanity.fatalAnrSignatureCount === 0 &&
    device.runtimeSanity.credentialPatternCount === 0,
  teardown:
    teardown.status === "PASS" &&
    teardown.verification.databaseDrift.length === 0,
};
if (!Object.values(prerequisites).every(Boolean)) {
  throw new Error(`Day 75 prerequisites failed: ${JSON.stringify(prerequisites)}`);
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
  day: 75,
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
  path.join(output, "day75-source-verification.json"),
  `${JSON.stringify(source, null, 2)}\n`,
);
if (source.status !== "PASS") throw new Error("Day 75 source freeze failed.");

const matrix = {
  schemaVersion: 1,
  day: 75,
  status: "PASS",
  generatedAt: new Date().toISOString(),
  cases: [
    {
      id: "D75-A11Y-01",
      requirement: "Semantics, contrast and 48dp touch targets",
      evidence: gates.gates.find((gate) => gate.id === "mobile-accessibility")?.rawLog,
      status: "PASS",
    },
    {
      id: "D75-VIEWPORT-01",
      requirement: "360/390/412/430 responsive and golden coverage",
      evidence: [
        gates.gates.find((gate) => gate.id === "mobile-responsive")?.rawLog,
        gates.gates.find((gate) => gate.id === "mobile-visual-goldens")?.rawLog,
      ],
      status: "PASS",
    },
    {
      id: "D75-TEXT-01",
      requirement: "Text scale through 2.0 without overflow",
      evidence: gates.gates.find((gate) => gate.id === "mobile-responsive")?.rawLog,
      status: "PASS",
    },
    {
      id: "D75-PERF-01",
      requirement: "Cold-start median/max and steady-state PSS within frozen thresholds",
      evidence: "output-evidence/day75/day75-device-metrics.json",
      observed: {
        medianMs: device.coldStarts.medianMs,
        maximumMs: device.coldStarts.maximumMs,
        totalPssKb: device.memory.totalPssKb,
      },
      status: "PASS",
    },
    {
      id: "D75-SEC-01",
      requirement: "Auth/privacy tests, production audit, fatal/ANR and credential scans",
      evidence: [
        gates.gates.find((gate) => gate.id === "mobile-auth-privacy")?.rawLog,
        gates.gates.find((gate) => gate.id === "backend-auth-privacy")?.rawLog,
        gates.gates.find((gate) => gate.id === "production-dependency-audit")?.rawLog,
        "output-evidence/day75/day75-device-metrics.json",
      ],
      status: "PASS",
    },
    {
      id: "D75-HARNESS-01",
      requirement: "Repository-native Prisma validation contract",
      evidence: [
        "output-evidence/day75/day75-prisma-validate.raw.txt",
        "output-evidence/day75/day75-prisma-remediation.json",
      ],
      status: "PASS",
      classification: "CLOSED_HARNESS_ENV_CONTRACT",
    },
    {
      id: "D75-FREEZE-01",
      requirement: "No production-source drift and clean teardown",
      evidence: [
        "output-evidence/day75/day75-source-verification.json",
        "output-evidence/day75/day75-teardown.json",
      ],
      status: "PASS",
    },
  ],
};
fs.writeFileSync(
  path.join(output, "day75-nonfunctional-matrix.json"),
  `${JSON.stringify(matrix, null, 2)}\n`,
);
const defects = {
  schemaVersion: 1,
  day: 75,
  status: "PASS",
  generatedAt: new Date().toISOString(),
  open: { P0: 0, P1: 0, P2: 0 },
  items: [],
};
fs.writeFileSync(
  path.join(output, "day75-defect-list.json"),
  `${JSON.stringify(defects, null, 2)}\n`,
);

const reportPath = path.join(
  root,
  "docs",
  "qa",
  "non-functional",
  "day75",
  "day75_nonfunctional_test_report.md",
);
const engineeringPath = path.join(
  root,
  "docs",
  "engineering",
  "day75_nonfunctional_test_status.md",
);
const exitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D75-EXIT-20260731.json",
);
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.mkdirSync(path.dirname(engineeringPath), { recursive: true });
fs.writeFileSync(
  reportPath,
  `# Day 75 — Accessibility, Viewport, Performance và Security Test

- Status: **PASS / RELEASE GATE PASS**
- Production source changes: **0/${currentFiles.length}**
- Open defects P0/P1/P2: **0/0/0**

## Verification

- Accessibility/semantics/contrast/48dp and adaptive primitives: PASS.
- Responsive widget and deterministic golden suites: PASS at the frozen 360/390/412/430 matrix; text scale through 2.0 has no tested overflow.
- Android API ${device.device.api}: five cold starts PASS; median **${device.coldStarts.medianMs} ms**, maximum **${device.coldStarts.maximumMs} ms**.
- Steady-state total PSS: **${device.memory.totalPssKb} KiB (${device.memory.totalPssMiB} MiB)**, below the frozen 512 MiB limit.
- Auth/privacy mobile and backend suites, lint, build, Prisma validate and production dependency audit: PASS.
- First-run Prisma gate failed because the D75 runner bypassed the repository-native validation wrapper; \`D75-HARNESS-001\` is preserved and closed by the exact wrapper command. No product source changed.
- Fatal/ANR signatures: 0; credential patterns in device log: 0.
- DB drift: 0; ports/emulator teardown: PASS.

Hosted iOS/VoiceOver remains G4C and is not claimed by this Windows lane.
`,
);
fs.writeFileSync(
  engineeringPath,
  `# Day 75 engineering status

- Gate: **PASS**
- Entry: \`docs/management/gates/D75-ENTRY-20260731.json\`
- Non-functional first-run: 9/10 PASS; the sole Prisma harness failure is preserved and closed by \`output-evidence/day75/day75-prisma-remediation.json\`.
- Matrix: \`output-evidence/day75/day75-nonfunctional-matrix.json\`
- Android metrics: \`output-evidence/day75/day75-device-metrics.json\`
- Source freeze and teardown: PASS/PASS.

No product or harness blocker remains. Day 76 may open as a no-defect FIX/INTEGRATION reconciliation lane.
`,
);
const exit = {
  schemaVersion: 1,
  gateId: "D75-EXIT-20260731",
  day: 75,
  lane: "TEST",
  status: "PASS",
  dayDoD: "PASS",
  releaseGate: "PASS",
  closedAt: new Date().toISOString(),
  dependency: "docs/management/gates/D74-EXIT-20260731.json",
  verification: {
    nonfunctionalGates: "9/10 first-run PASS; Prisma remediation PASS",
    matrix: `${matrix.cases.length}/${matrix.cases.length} PASS`,
    viewports: entry.thresholds.viewports,
    textScales: entry.thresholds.textScales,
    coldStartSamples: device.coldStarts.samples.length,
    coldStartMedianMs: device.coldStarts.medianMs,
    coldStartMaximumMs: device.coldStarts.maximumMs,
    totalPssKb: device.memory.totalPssKb,
    fatalAnr: device.runtimeSanity.fatalAnrSignatureCount,
    credentialPatterns: device.runtimeSanity.credentialPatternCount,
    productionSourceChanges: changes.length,
    finalDatabaseDrift: teardown.verification.databaseDrift.length,
    teardown: teardown.status,
  },
  openDefects: defects.open,
  closedHarnessBlockers: [
    "D75-HARNESS-001 direct Prisma CLI bypassed repository validation wrapper",
    "D75-HARNESS-002 PowerShell PID reserved-variable collision in device metrics",
  ],
  artifacts: {
    report: normalize(path.relative(root, reportPath)),
    engineeringStatus: normalize(path.relative(root, engineeringPath)),
    matrix: "output-evidence/day75/day75-nonfunctional-matrix.json",
    defectList: "output-evidence/day75/day75-defect-list.json",
    deviceMetrics: "output-evidence/day75/day75-device-metrics.json",
    sourceVerification: "output-evidence/day75/day75-source-verification.json",
    teardown: "output-evidence/day75/day75-teardown.json",
  },
  safety: {
    productionSourceChanged: false,
    productionDataTouched: false,
    historicalDay74Changed: false,
    secretsStored: false,
    iosVoiceOverClaimed: false,
  },
  next: {
    day: 76,
    status: "READY_FOR_ENTRY",
    condition: "Open as no-defect non-functional FIX/INTEGRATION reconciliation.",
  },
};
fs.writeFileSync(exitPath, `${JSON.stringify(exit, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      gates: gates.gates.length,
      cases: matrix.cases.length,
      sourceChanges: changes.length,
      openDefects: defects.open,
      teardown: teardown.status,
    },
    null,
    2,
  ),
);
