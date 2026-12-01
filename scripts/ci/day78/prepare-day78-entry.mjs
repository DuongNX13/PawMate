import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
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

const day77Exit = readJson("docs/management/gates/D77-EXIT-20260731.json");
const day77Manifest = readJson(
  "output-evidence/day77/day77-evidence-manifest-validation.json",
);
const day77Baseline = readJson(
  "output-evidence/day77/day77-production-source-baseline.json",
);
if (
  day77Exit.status !== "PASS" ||
  day77Exit.releaseGate !== "PASS" ||
  day77Manifest.status !== "PASS" ||
  day77Exit.findings.openP0 !== 0 ||
  day77Exit.findings.openP1 !== 0 ||
  day77Exit.findings.openP2 !== 0 ||
  day77Exit.findings.openHarness !== 0
) {
  throw new Error("Day 77 is not a clean dependency for Day 78.");
}

const files = day77Baseline.files.map((file) => {
  const bytes = fs.readFileSync(path.join(root, file.path));
  return { path: file.path, bytes: bytes.length, sha256: sha256(bytes) };
});
const fingerprint = sha256(
  Buffer.from(
    files.map((file) => `${file.sha256} ${file.bytes} ${file.path}`).join("\n"),
  ),
);
const day77AllowedChange =
  "mobile/lib/features/vets/application/vet_finder_session_provider.dart";
const changedSinceDay77Entry = files.filter((file, index) => {
  const before = day77Baseline.files[index];
  return file.bytes !== before.bytes || file.sha256 !== before.sha256;
});
if (
  changedSinceDay77Entry.length !== 1 ||
  changedSinceDay77Entry[0].path !== day77AllowedChange
) {
  throw new Error(
    `Unexpected source changes after Day 77: ${JSON.stringify(changedSinceDay77Entry)}`,
  );
}

const openedAt = new Date().toISOString();
const branch = execFileSync("git", ["branch", "--show-current"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const head = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim();
const baseline = {
  schemaVersion: 1,
  day: 78,
  status: "FROZEN",
  capturedAt: openedAt,
  branch,
  head,
  sourceRoots: day77Baseline.sourceRoots,
  sourceFileCount: files.length,
  sourceFingerprintSha256: fingerprint,
  files,
  expectedNewFiles: ["mobile/config/day78-production-release.json"],
};
const gate = {
  schemaVersion: 1,
  gateId: "D78-ENTRY-20260731",
  day: 78,
  lane: "RELEASE/GATE",
  status: "PASS",
  openedAt,
  objective:
    "Create Android APK/AAB release candidates with fail-closed non-debug signing and production runtime configuration, then prove install, launch, version, certificate, rollback and G8 readiness.",
  dependency: {
    exit: "docs/management/gates/D77-EXIT-20260731.json",
    status: day77Exit.status,
    releaseGate: day77Exit.releaseGate,
    manifestValidation: day77Manifest.status,
    openP0: day77Exit.findings.openP0,
    openP1: day77Exit.findings.openP1,
    openP2: day77Exit.findings.openP2,
    openHarness: day77Exit.findings.openHarness,
  },
  signingBaseline: {
    status: "BLOCKED_RELEASE_SIGNING",
    cause:
      "mobile/android/app/build.gradle.kts explicitly used the debug signing configuration and no release credential was configured.",
    remediation:
      "Replace debug fallback with an environment-only fail-closed signing contract; provision a Windows-DPAPI-protected internal RC key outside the repo; prove APK/AAB signatures are not Android debug certificates.",
    productionPlayKeyClaimed: false,
  },
  runtimeConfigBaseline: {
    status: "BLOCKED_RELEASE_CONFIG",
    cause:
      "No production dart-define file existed, so Android defaulted to http://10.0.2.2:3000.",
    requiredApiBaseUrl: "https://pawmate-api-yteu.onrender.com",
    liveHealthProof: {
      checkedAt: "2026-07-31T17:27:10.2105400+07:00",
      endpoint: "https://pawmate-api-yteu.onrender.com/health",
      httpStatus: 200,
      response: { status: "ok" },
    },
    requiredRescueFlags: "false/false",
    qaDefinesForbidden: true,
  },
  sourceBaseline: {
    path: "output-evidence/day78/day78-production-source-baseline.json",
    files: files.length,
    sha256: fingerprint,
  },
  productAllowlist: [
    "mobile/android/app/build.gradle.kts",
    "mobile/config/day78-production-release.json",
  ],
  evidenceAllowlist: [
    "scripts/ci/day78/**",
    "output-evidence/day78/**",
    "docs/qa/release-readiness/day78/**",
    "docs/engineering/day78_android_release_status.md",
    "docs/management/gates/D78-*.json",
    "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  ],
  denylist: [
    "backend/**",
    "mobile/lib/**",
    "mobile/assets/**",
    "mobile/pubspec.yaml",
    "mobile/pubspec.lock",
    "mobile/android/app/src/**",
    "output-evidence/day65/**",
    "output-evidence/day66/**",
    "output-evidence/day67/**",
    "output-evidence/day68/**",
    "output-evidence/day69/**",
    "output-evidence/day70/**",
    "output-evidence/day71/**",
    "output-evidence/day72/**",
    "output-evidence/day73/**",
    "output-evidence/day74/**",
    "output-evidence/day75/**",
    "output-evidence/day76/**",
    "output-evidence/day77/**",
  ],
  requiredVerification: [
    "Unsigned/unconfigured release build fails closed and never falls back to the Android debug key",
    "Internal RC signing material is outside the repo and password is protected by Windows DPAPI",
    "Production config uses HTTPS API, Rescue false/false and no QA-only define",
    "Release APK and AAB both build, have stable hashes and carry the same non-debug certificate",
    "Release APK installs and launches on a fresh Android API 35 emulator",
    "Version/package/config/certificate/fatal-ANR/credential scan and rollback checklist PASS",
    "Final G8 report, exit gate, ledger and evidence manifest PASS",
  ],
  stopConditions: [
    "Stop G8 if release build succeeds without explicit release signing values.",
    "Stop G8 if certificate subject or alias identifies Android Debug.",
    "Stop G8 if the release config points to localhost, 10.0.2.2, plain HTTP or enables Rescue production flags.",
    "Stop G8 if any P0/P1 is open or APK install/launch fails.",
    "Do not claim Google Play production signing; this lane creates an internal Android RC certificate only.",
  ],
  branch,
  head,
  iosVoiceOver: "G4C_OUT_OF_SCOPE",
};
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(
  path.join(output, "day78-production-source-baseline.json"),
  `${JSON.stringify(baseline, null, 2)}\n`,
);
fs.writeFileSync(
  path.join(root, "docs", "management", "gates", "D78-ENTRY-20260731.json"),
  `${JSON.stringify(gate, null, 2)}\n`,
);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      sourceFiles: files.length,
      fingerprint,
      entryBlockers: [
        gate.signingBaseline.status,
        gate.runtimeConfigBaseline.status,
      ],
      exactAllowlist: gate.productAllowlist,
    },
    null,
    2,
  ),
);
