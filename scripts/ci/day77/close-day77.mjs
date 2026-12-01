import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const output = path.join(root, "output-evidence", "day77");
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const normalize = (value) => value.replaceAll("\\", "/");

const entry = readJson("docs/management/gates/D77-ENTRY-20260731.json");
const focused = readJson(
  "output-evidence/day77/day77-focused-fixes-result.json",
);
const full = readJson("output-evidence/day77/day77-full-gates-result.json");
const build = readJson("output-evidence/day77/day77-android-build-result.json");
const device = readJson(
  "output-evidence/day77/day77-device-verification.json",
);
const integration = readJson(
  "output-evidence/day77/day77-integration-journeys-result.json",
);
const cleanup = readJson("output-evidence/day77/day77-fixture-cleanup.json");
const teardown = readJson("output-evidence/day77/day77-teardown.json");
const baseline = readJson(
  "output-evidence/day77/day77-production-source-baseline.json",
);

const expectedProductChanges = entry.productAllowlist.slice().sort();
const focusedClosed = focused.findings
  .filter((finding) => finding.status === "CLOSED")
  .map((finding) => finding.id)
  .sort();
const expectedClosures = entry.findingsToClose
  .map((finding) => finding.id)
  .sort();
const prerequisites = {
  entry: entry.status === "PASS",
  focused:
    focused.status === "PASS" &&
    focused.retries === 0 &&
    focused.hitTestWarningCount === 0 &&
    JSON.stringify(focusedClosed) === JSON.stringify(expectedClosures),
  full:
    full.status === "PASS" &&
    full.retries === 0 &&
    full.gates.length === 7 &&
    full.gates.every((gate) => gate.status === "PASS") &&
    full.mobile.coverage.percent >= full.mobile.coverage.threshold &&
    full.mobile.hitTestWarningCount === 0,
  build:
    build.status === "PASS" &&
    build.artifact.testOnly === true &&
    build.artifact.stagingFlags === "true/true",
  device:
    device.status === "PASS" &&
    device.journeys.length === 3 &&
    device.journeys.every((journey) => journey.status === "PASS") &&
    device.fatalAnrSignatureCount === 0,
  integration:
    integration.status === "PASS" &&
    integration.retries === 0 &&
    integration.journeys.length === 5 &&
    integration.journeys.every((journey) => journey.status === "PASS") &&
    integration.fatalAnrSignatureCount === 0,
  cleanup:
    cleanup.status === "PASS" &&
    cleanup.drift.length === 0 &&
    cleanup.productionDataTouched === false,
  teardown:
    teardown.status === "PASS" &&
    teardown.verification.databaseDrift.length === 0 &&
    Object.values(teardown.verification.ports).every(
      (status) => status === "STOPPED",
    ) &&
    teardown.verification.emulatorPresent === false,
};
if (!Object.values(prerequisites).every(Boolean)) {
  throw new Error(
    `Day 77 prerequisites failed: ${JSON.stringify(prerequisites)}`,
  );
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
const changePaths = changes.map((file) => file.path).sort();
const currentFingerprint = sha256(
  Buffer.from(
    currentFiles
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
  ),
);
const source = {
  schemaVersion: 1,
  day: 77,
  status:
    JSON.stringify(changePaths) === JSON.stringify(expectedProductChanges)
      ? "PASS"
      : "FAIL",
  verifiedAt: new Date().toISOString(),
  files: currentFiles.length,
  baselineFingerprintSha256: baseline.sourceFingerprintSha256,
  currentFingerprintSha256: currentFingerprint,
  expectedProductChanges,
  productionChanges: changes.length,
  changes,
};
fs.writeFileSync(
  path.join(output, "day77-source-allowlist-verification.json"),
  `${JSON.stringify(source, null, 2)}\n`,
);
if (source.status !== "PASS") {
  throw new Error(
    `Day 77 source allowlist failed: ${JSON.stringify(changePaths)}`,
  );
}

const reportPath = path.join(
  root,
  "docs",
  "qa",
  "release-readiness",
  "day77",
  "day77_final_stabilization_report.md",
);
const defectsPath = path.join(
  root,
  "docs",
  "qa",
  "release-readiness",
  "day77",
  "day77_final_defect_ledger.md",
);
const engineeringPath = path.join(
  root,
  "docs",
  "engineering",
  "day77_final_stabilization_status.md",
);
const exitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D77-EXIT-20260731.json",
);
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.mkdirSync(path.dirname(engineeringPath), { recursive: true });

fs.writeFileSync(
  reportPath,
  `# Day 77 — Final Stabilization và Full Automated Retest

- Status: **PASS / RELEASE GATE PASS**
- Historical findings entering/closed/open: **2/2/0**
- Production changes: **${changes.length}/${currentFiles.length}**, đúng exact allowlist.

## Closure

- \`D67-P2-002\`: CLOSED — total kết quả phòng khám được chuẩn hóa không thấp hơn số card thực tế ở cả replace và append page.
- \`D67-HARNESS-001\`: CLOSED — golden 320×568 cuộn CTA đăng nhập vào viewport trước khi tap; formal run có 0 hit-test warning.

## Full verification

- Focused regression: PASS first formal run, retries 0.
- Flutter: ${full.mobile.passed} pass + ${full.mobile.skipped} intentional skip; line coverage ${full.mobile.coverage.percent}% (threshold ${full.mobile.coverage.threshold}%); analyze PASS.
- Backend: ${full.backend.passed} pass + ${full.backend.skipped} configured skip; coverage/lint/build/Prisma/production audit PASS.
- Exact Day 77 APK: ${build.artifact.bytes} bytes, SHA-256 \`${build.artifact.sha256}\`.
- Android API ${device.device.api}: adoption black-box 3/3 PASS; cross-phase journeys 5/5 PASS; fatal/ANR 0.
- Synthetic cleanup và teardown: DB drift 0, production data untouched, ports/emulator stopped.

Không còn P0/P1/P2 hay harness blocker mở. Day 78 chỉ được mở sau khi manifest Day 77 PASS.
`,
);
fs.writeFileSync(
  defectsPath,
  `# Day 77 — Final defect ledger

| ID | Severity | Type | Entering | Exit | Evidence |
|---|---|---|---|---|---|
| D67-P2-002 | P2 | Product | OPEN | CLOSED | \`output-evidence/day77/day77-focused-fixes-result.json\` |
| D67-HARNESS-001 | P2 | Harness | OPEN | CLOSED | \`output-evidence/day77/day77-focused-fixes-result.json\` |

## Exit totals

- Open P0: **0**
- Open P1: **0**
- Open P2: **0**
- Open harness blocker: **0**
- Intentional/configured skips: Flutter **${full.mobile.skipped}**, backend **${full.backend.skipped}**; không được diễn giải là test PASS.
- Hosted iOS/VoiceOver: giữ ở **G4C**, ngoài Windows Android lane và không được claim tại Day 77.
`,
);
fs.writeFileSync(
  engineeringPath,
  `# Day 77 engineering status

- Gate: **PASS**
- Focused closures: **2/2 CLOSED**, retries 0.
- Full automated gates: **7/7 PASS**.
- Android device: adoption **3/3**, integration **5/5**, fatal/ANR **0**.
- Source allowlist: **PASS** (${changes.length} exact product file).
- Cleanup/teardown: **PASS/PASS**, DB drift 0.

Day 78 is ready for Android release build and G8 release-candidate sign-off after Day 77 manifest validation PASS.
`,
);

const exit = {
  schemaVersion: 1,
  gateId: "D77-EXIT-20260731",
  day: 77,
  lane: "FINAL_STABILIZATION/FULL_AUTOMATED_RETEST",
  status: "PASS",
  dayDoD: "PASS",
  releaseGate: "PASS",
  closedAt: new Date().toISOString(),
  dependency: "docs/management/gates/D76-EXIT-20260731.json",
  findings: {
    entering: expectedClosures,
    closed: focusedClosed,
    openP0: 0,
    openP1: 0,
    openP2: 0,
    openHarness: 0,
  },
  verification: {
    focused: focused.status,
    focusedRetries: focused.retries,
    fullGates: `${full.gates.length}/${full.gates.length} PASS`,
    mobilePassed: full.mobile.passed,
    mobileIntentionalSkipped: full.mobile.skipped,
    mobileCoveragePercent: full.mobile.coverage.percent,
    backendPassed: full.backend.passed,
    backendConfiguredSkipped: full.backend.skipped,
    adoptionJourneys: `${device.journeys.length}/${device.journeys.length} PASS`,
    integrationJourneys: `${integration.journeys.length}/${integration.journeys.length} PASS`,
    fatalAnr: device.fatalAnrSignatureCount + integration.fatalAnrSignatureCount,
    productionSourceChanges: changes.length,
    productionChangePaths: changePaths,
    finalDatabaseDrift: teardown.verification.databaseDrift.length,
    teardown: teardown.status,
  },
  exactBuild: build.artifact,
  artifacts: {
    report: normalize(path.relative(root, reportPath)),
    defectLedger: normalize(path.relative(root, defectsPath)),
    engineeringStatus: normalize(path.relative(root, engineeringPath)),
    focused: "output-evidence/day77/day77-focused-fixes-result.json",
    fullGates: "output-evidence/day77/day77-full-gates-result.json",
    device: "output-evidence/day77/day77-device-verification.json",
    integration: "output-evidence/day77/day77-integration-journeys-result.json",
    cleanup: "output-evidence/day77/day77-fixture-cleanup.json",
    sourceVerification:
      "output-evidence/day77/day77-source-allowlist-verification.json",
    teardown: "output-evidence/day77/day77-teardown.json",
  },
  safety: {
    productionDataTouched: false,
    secretsStored: false,
    releaseSigningClaimed: false,
    iosVoiceOverClaimed: false,
  },
  knownExceptions: {
    flutterIntentionalSkipped: full.mobile.skipped,
    backendConfiguredSkipped: full.backend.skipped,
    iosVoiceOver: "G4C_OUT_OF_SCOPE",
  },
  next: { day: 78, status: "READY_AFTER_MANIFEST_PASS" },
};
fs.writeFileSync(exitPath, `${JSON.stringify(exit, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      closedFindings: focusedClosed,
      fullGates: full.gates.length,
      adoptionJourneys: device.journeys.length,
      integrationJourneys: integration.journeys.length,
      productionChanges: changePaths,
      teardown: teardown.status,
    },
    null,
    2,
  ),
);
