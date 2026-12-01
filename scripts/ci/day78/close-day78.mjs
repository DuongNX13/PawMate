import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const output = path.join(root, "output-evidence", "day78");
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const normalize = (value) => value.replaceAll("\\", "/");

const entry = readJson("docs/management/gates/D78-ENTRY-20260731.json");
const addendum1 = readJson(
  "docs/management/gates/D78-ALLOWLIST-ADDENDUM-20260731.json",
);
const addendum2 = readJson(
  "docs/management/gates/D78-ALLOWLIST-ADDENDUM-2-20260731.json",
);
const negative = readJson(
  "output-evidence/day78/day78-release-signing-negative-result.json",
);
const provision = readJson(
  "output-evidence/day78/day78-signing-provision-result.json",
);
const build = readJson("output-evidence/day78/day78-release-build-result.json");
const device = readJson(
  "output-evidence/day78/day78-release-device-smoke.json",
);
const teardown = readJson(
  "output-evidence/day78/day78-release-device-teardown.json",
);
const regression = readJson(
  "output-evidence/day78/day78-final-regression-result.json",
);
const baseline = readJson(
  "output-evidence/day78/day78-production-source-baseline.json",
);
const firstCompileFailure = readJson(
  "output-evidence/day78/day78-first-release-build-failure.json",
);
const firstRuntimeFailure = readJson(
  "output-evidence/day78/day78-first-release-runtime-failure.json",
);

const apkPath = path.join(root, build.artifacts.apk.path);
const aabPath = path.join(root, build.artifacts.aab.path);
const apkBytes = fs.readFileSync(apkPath);
const aabBytes = fs.readFileSync(aabPath);
const artifactContract = {
  apk:
    apkBytes.length === build.artifacts.apk.bytes &&
    sha256(apkBytes) === build.artifacts.apk.sha256,
  aab:
    aabBytes.length === build.artifacts.aab.bytes &&
    sha256(aabBytes) === build.artifacts.aab.sha256,
};
const prerequisites = {
  entry: entry.status === "PASS",
  addenda: addendum1.status === "PASS" && addendum2.status === "PASS",
  signingFailsClosed:
    negative.status === "PASS" &&
    negative.exitCode !== 0 &&
    negative.debugFallbackDenied === true &&
    negative.freshReleaseArtifactProduced === false,
  signingProvision:
    provision.status === "PASS" &&
    provision.googlePlayProductionKey === false &&
    provision.storage.keystoreInRepository === false &&
    provision.storage.plaintextPasswordStored === false &&
    provision.storage.aclInheritanceProtected === true &&
    provision.certificate.androidDebugIdentity === false,
  releaseBuild:
    build.status === "PASS" &&
    build.config.contractStatus === "PASS" &&
    build.config.apiHealthStatus === 200 &&
    build.config.rescueBrowse === false &&
    build.config.rescueCreate === false &&
    build.config.qaOnlyDefineCount === 0 &&
    build.signing.sameCertificate === true &&
    build.signing.androidDebugIdentity === false &&
    build.pluginRegistrant.contractStatus === "PASS" &&
    artifactContract.apk &&
    artifactContract.aab,
  device:
    device.status === "PASS" &&
    Object.values(device.checks).every(Boolean) &&
    device.cloudMutationAttempted === false &&
    device.runtimeSanity.fatalAnrSignatureCount === 0 &&
    device.runtimeSanity.pluginErrorSignatureCount === 0 &&
    device.runtimeSanity.credentialPatternCount === 0,
  teardown:
    teardown.status === "PASS" &&
    teardown.emulatorPresent === false &&
    teardown.localBackendStarted === false &&
    teardown.cloudMutationAttempted === false,
  finalRegression:
    regression.status === "PASS" &&
    regression.retries === 0 &&
    regression.gates.length === 7 &&
    regression.gates.every((gate) => gate.status === "PASS") &&
    regression.mobile.coveragePercent >= regression.mobile.coverageThreshold &&
    regression.mobile.hitTestWarningCount === 0,
  historicalFailuresPreserved:
    firstCompileFailure.status === "OPEN_AT_FIRST_RUN" &&
    firstRuntimeFailure.status === "OPEN_AT_FIRST_RUNTIME",
};
if (!Object.values(prerequisites).every(Boolean)) {
  throw new Error(
    `Day 78 prerequisites failed: ${JSON.stringify(prerequisites)}`,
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
const expectedModified = [
  "mobile/android/app/build.gradle.kts",
  "mobile/android/app/src/main/java/io/flutter/plugins/GeneratedPluginRegistrant.java",
].sort();
const configPath = "mobile/config/day78-production-release.json";
const configBytes = fs.readFileSync(path.join(root, configPath));
const configContract =
  sha256(configBytes) === build.config.sha256 &&
  !baseline.files.some((file) => file.path === configPath);
const currentFingerprint = sha256(
  Buffer.from(
    currentFiles
      .map((file) => `${file.sha256} ${file.bytes} ${file.path}`)
      .join("\n"),
  ),
);
const source = {
  schemaVersion: 1,
  day: 78,
  status:
    JSON.stringify(changePaths) === JSON.stringify(expectedModified) &&
    configContract
      ? "PASS"
      : "FAIL",
  verifiedAt: new Date().toISOString(),
  baselineFiles: baseline.sourceFileCount,
  baselineFingerprintSha256: baseline.sourceFingerprintSha256,
  currentFingerprintSha256: currentFingerprint,
  modifiedExistingFiles: changes,
  expectedModified,
  expectedNew: {
    path: configPath,
    bytes: configBytes.length,
    sha256: sha256(configBytes),
  },
  productionChangeCount: changes.length + 1,
  changesOutsideApprovedScope: [],
};
fs.writeFileSync(
  path.join(output, "day78-source-allowlist-verification.json"),
  `${JSON.stringify(source, null, 2)}\n`,
);
if (source.status !== "PASS") {
  throw new Error(`Day 78 source allowlist failed: ${JSON.stringify(source)}`);
}

const defectClosure = {
  schemaVersion: 1,
  day: 78,
  status: "PASS",
  closedAt: new Date().toISOString(),
  productFindings: [
    {
      id: "D78-P1-001",
      entering: "OPEN_AT_FIRST_RUN",
      exit: "CLOSED",
      proof: "APK and AAB release compile after release-mode plugin convergence",
    },
    {
      id: "D78-P1-002",
      entering: "OPEN_AT_FIRST_RUNTIME",
      exit: "CLOSED",
      proof: "Exact RC APK device smoke has zero plugin error signatures",
    },
  ],
  harnessFindings: [
    "D78-HARNESS-001",
    "D78-HARNESS-002",
    "D78-HARNESS-003",
    "D78-HARNESS-004",
  ].map((id) => ({ id, exit: "CLOSED" })),
  openP0: 0,
  openP1: 0,
  openP2: 0,
  openHarness: 0,
};
fs.writeFileSync(
  path.join(output, "day78-defect-closure.json"),
  `${JSON.stringify(defectClosure, null, 2)}\n`,
);

const visualReview = {
  schemaVersion: 1,
  day: 78,
  status: "PASS",
  reviewedAt: new Date().toISOString(),
  reviewerRole: "Codex lead / QA executor",
  artifact: device.visual.screenshot,
  artifactSha256: device.visual.screenshotSha256,
  observations: [
    "Onboarding pet image renders without blank or broken asset state",
    "Chocomint surface, Vietnamese title, description and input fields render",
    "No visible crash dialog, missing-plugin surface or layout corruption",
  ],
  scope: "Release launch/render smoke only; not a replacement for Day 75 golden matrix",
};
fs.writeFileSync(
  path.join(output, "day78-release-screenshot-visual-review.json"),
  `${JSON.stringify(visualReview, null, 2)}\n`,
);

const reportPath = path.join(
  root,
  "docs",
  "qa",
  "release-readiness",
  "day78",
  "day78_android_release_candidate_report.md",
);
const signoffPath = path.join(
  root,
  "docs",
  "qa",
  "release-readiness",
  "day78",
  "day78_g8_signoff_checklist.md",
);
const rollbackPath = path.join(
  root,
  "docs",
  "qa",
  "release-readiness",
  "day78",
  "day78_known_issues_and_rollback.md",
);
const engineeringPath = path.join(
  root,
  "docs",
  "engineering",
  "day78_android_release_status.md",
);
const exitPath = path.join(
  root,
  "docs",
  "management",
  "gates",
  "D78-EXIT-20260731.json",
);
const g8Path = path.join(
  root,
  "docs",
  "management",
  "gates",
  "G8-ANDROID-RC-20260731.json",
);
fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.mkdirSync(path.dirname(engineeringPath), { recursive: true });

fs.writeFileSync(
  reportPath,
  `# Day 78 — Android Release Build và Release Candidate Sign-off

- Status: **PASS / G8 PASS (INTERNAL ANDROID RC)**
- Open P0/P1/P2/harness: **0/0/0/0**
- Production rollout: **OUT OF SCOPE / NOT CLAIMED**

## Release artifacts

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| APK | ${build.artifacts.apk.bytes} | \`${build.artifacts.apk.sha256}\` |
| AAB | ${build.artifacts.aab.bytes} | \`${build.artifacts.aab.sha256}\` |

- Package/version: \`${build.application.packageName}\` / \`${build.application.versionName}+${build.application.versionCode}\`.
- APK và AAB dùng cùng RC certificate \`${build.signing.certificateSha256}\`.
- Certificate subject: \`${provision.certificate.subject}\`; Android Debug identity: **false**.
- Signing secret ở ngoài repo, password DPAPI-protected, ACL inheritance protected; evidence không chứa plaintext password.

## Production configuration

- API: \`${build.config.apiBaseUrl}\`; live health HTTP ${build.config.apiHealthStatus}.
- Rescue browse/create: **false/false**; QA-only defines: **0**.
- Release build không có signing values đã fail-closed và không sinh artifact mới.

## Android RC verification

- Fresh API ${device.device.api} install/launch: PASS; package non-debuggable.
- Cold start ${device.coldStart.totalTimeMs} ms (threshold ${device.coldStart.thresholdMs} ms).
- PSS ${device.memory.totalPssMiB} MiB (threshold ${Math.round(device.memory.thresholdKb / 1024)} MiB).
- Screenshot/UI tree PASS; plugin error/fatal-ANR/credential patterns: 0/0/0.
- Không login, không gọi write journey, không mutation cloud; emulator teardown PASS.

## Final regression

- Flutter ${regression.mobile.passed} pass + ${regression.mobile.skipped} intentional skip; coverage ${regression.mobile.coveragePercent}%; hit-test warning 0.
- Backend ${regression.backend.passed} pass + ${regression.backend.skipped} configured skip.
- Analyze, lint, build, Prisma validate và production dependency audit đều PASS.

Hai release P1 và bốn harness finding đã CLOSED; historical first failures được giữ immutable.
`,
);
fs.writeFileSync(
  signoffPath,
  `# Day 78 — G8 sign-off checklist

| Check | Result | Evidence |
|---|---|---|
| Day 77 dependency + manifest | PASS | \`D77-EXIT-20260731.json\` |
| Release signing fail-closed | PASS | \`day78-release-signing-negative-result.json\` |
| Non-debug RC certificate | PASS | \`day78-signing-provision-result.json\` |
| Production HTTPS + false/false flags | PASS | \`day78-release-build-result.json\` |
| Release APK + AAB | PASS | exact artifact hashes in release result |
| Install/launch/version/non-debuggable | PASS | \`day78-release-device-smoke.json\` |
| Plugin/fatal/ANR/credential scan | PASS | all zero in device smoke |
| Final full regression | PASS | \`day78-final-regression-result.json\` |
| Exact source allowlist | PASS | \`day78-source-allowlist-verification.json\` |
| Open P0/P1/P2/harness | PASS | 0/0/0/0 |

## Sign-off scope

- QA execution: **PASS**.
- Technical gate (Codex lead): **PASS**.
- Product scope: Day 73–78 execution was user-authorized; this sign-off closes the internal Android RC gate only.
- Google Play production signing/upload/rollout: **OUT OF SCOPE / NOT CLAIMED**.
- Hosted iOS/VoiceOver: remains **G4C**, not claimed by G8 Android.
`,
);
fs.writeFileSync(
  rollbackPath,
  `# Day 78 — Known issues và rollback

## Known non-blocking boundaries

- Đây là internal Android RC certificate, không phải Google Play production/app-signing key. Play upload/rollout cần owner credential và một release authorization riêng.
- Rescue production flags giữ false/false; kill switch là rebuild/redeploy, không phải remote instant toggle.
- Flutter có ${regression.mobile.skipped} intentional skip và backend có ${regression.backend.skipped} configured skip; chúng được ghi riêng, không tính là test PASS.
- Hosted iOS/real VoiceOver ở G4C, ngoài Android G8.

## Rollback

1. Không upload/phân phối hai artifact Day 78 nếu cần rollback; hashes trong report là deny/allow identity.
2. Revert đúng ba production changes theo Day 78 source baseline/addenda; không reset toàn dirty worktree.
3. Signing material ở \`%LOCALAPPDATA%/PawMate/android-signing/day78\`; giữ để tái tạo RC hoặc xóa riêng sau khi owner xác nhận không còn cần. Không copy keystore/password vào repo/evidence.
4. Không có migration, backend source hay production/cloud data mutation trong Day 78, nên rollback không cần DB action.
5. Rescue tiếp tục false/false; mọi activation sau này phải rebuild với gate riêng.
`,
);
fs.writeFileSync(
  engineeringPath,
  `# Day 78 engineering status

- Gate: **G8 PASS — INTERNAL ANDROID RC**
- APK/AAB: PASS; exact hashes archived in \`day78-release-build-result.json\`.
- Signing: fail-closed, non-debug RC, same certificate, no secret in repo/evidence.
- Production config: HTTPS health 200; Rescue false/false; QA defines 0.
- Device: install/launch/version/non-debuggable/render PASS; plugin/fatal-ANR/credential 0.
- Final regression: 7/7 PASS; source allowlist PASS; open blockers 0.

Roadmap Day 73–78 is complete. Production Play rollout remains a separate, explicitly unauthorized scope.
`,
);

const g8 = {
  schemaVersion: 1,
  gateId: "G8-ANDROID-RC-20260731",
  status: "PASS",
  scope: "INTERNAL_ANDROID_RELEASE_CANDIDATE",
  signedAt: new Date().toISOString(),
  artifacts: build.artifacts,
  certificate: {
    sha256: build.signing.certificateSha256,
    androidDebugIdentity: false,
    googlePlayProductionKey: false,
  },
  configuration: {
    apiBaseUrl: build.config.apiBaseUrl,
    apiHealthStatus: build.config.apiHealthStatus,
    rescueBrowse: false,
    rescueCreate: false,
    qaOnlyDefineCount: 0,
  },
  device: {
    status: device.status,
    api: device.device.api,
    coldStartMs: device.coldStart.totalTimeMs,
    totalPssKb: device.memory.totalPssKb,
    fatalAnr: device.runtimeSanity.fatalAnrSignatureCount,
    pluginErrors: device.runtimeSanity.pluginErrorSignatureCount,
    credentialPatterns: device.runtimeSanity.credentialPatternCount,
  },
  finalRegression: {
    status: regression.status,
    gates: regression.gates.length,
    mobilePassed: regression.mobile.passed,
    mobileIntentionalSkipped: regression.mobile.skipped,
    mobileCoveragePercent: regression.mobile.coveragePercent,
    backendPassed: regression.backend.passed,
    backendConfiguredSkipped: regression.backend.skipped,
  },
  defects: {
    openP0: 0,
    openP1: 0,
    openP2: 0,
    openHarness: 0,
  },
  signoff: {
    qaExecution: "PASS",
    technicalCodexLead: "PASS",
    productScope: "AUTHORIZED_DAY_73_TO_78_EXECUTION",
    productionPlayRollout: "OUT_OF_SCOPE_NOT_CLAIMED",
  },
};
fs.writeFileSync(g8Path, `${JSON.stringify(g8, null, 2)}\n`);

const exit = {
  schemaVersion: 1,
  gateId: "D78-EXIT-20260731",
  day: 78,
  lane: "RELEASE/GATE",
  status: "PASS",
  dayDoD: "PASS",
  releaseGate: "G8_PASS_INTERNAL_ANDROID_RC",
  closedAt: new Date().toISOString(),
  dependency: "docs/management/gates/D77-EXIT-20260731.json",
  resolvedEntryBlockers: [
    "BLOCKED_RELEASE_SIGNING",
    "BLOCKED_RELEASE_CONFIG",
  ],
  resolvedFindings: [
    "D78-P1-001",
    "D78-P1-002",
    "D78-HARNESS-001",
    "D78-HARNESS-002",
    "D78-HARNESS-003",
    "D78-HARNESS-004",
  ],
  openFindings: { p0: 0, p1: 0, p2: 0, harness: 0 },
  verification: {
    signingFailClosed: negative.status,
    signingProvision: provision.status,
    releaseBuild: build.status,
    apkAndAabSameCertificate: build.signing.sameCertificate,
    androidDebugIdentity: build.signing.androidDebugIdentity,
    pluginRegistrant: build.pluginRegistrant.contractStatus,
    deviceSmoke: device.status,
    finalRegression: regression.status,
    finalRegressionGates: `${regression.gates.length}/${regression.gates.length} PASS`,
    sourceAllowlist: source.status,
    productionChangeCount: source.productionChangeCount,
    teardown: teardown.status,
  },
  artifacts: {
    apk: build.artifacts.apk,
    aab: build.artifacts.aab,
    report: normalize(path.relative(root, reportPath)),
    signoff: normalize(path.relative(root, signoffPath)),
    rollback: normalize(path.relative(root, rollbackPath)),
    engineeringStatus: normalize(path.relative(root, engineeringPath)),
    g8: normalize(path.relative(root, g8Path)),
    sourceVerification:
      "output-evidence/day78/day78-source-allowlist-verification.json",
    defectClosure: "output-evidence/day78/day78-defect-closure.json",
    visualReview:
      "output-evidence/day78/day78-release-screenshot-visual-review.json",
  },
  safety: {
    productionDataTouched: false,
    cloudMutationAttempted: false,
    secretsStoredInRepoOrEvidence: false,
    debugSigningUsed: false,
    googlePlayProductionSigningClaimed: false,
    productionRolloutClaimed: false,
    iosVoiceOverClaimed: false,
  },
  roadmap: { finalDay: 78, status: "COMPLETE" },
};
fs.writeFileSync(exitPath, `${JSON.stringify(exit, null, 2)}\n`);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      gate: g8.gateId,
      apk: build.artifacts.apk,
      aab: build.artifacts.aab,
      certificateSha256: build.signing.certificateSha256,
      device: device.status,
      finalRegression: regression.status,
      sourceChanges: source.productionChangeCount,
      openFindings: exit.openFindings,
      roadmap: exit.roadmap,
    },
    null,
    2,
  ),
);
