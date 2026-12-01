import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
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

const day74Exit = readJson("docs/management/gates/D74-EXIT-20260731.json");
const day74Manifest = readJson(
  "output-evidence/day74/day74-evidence-manifest-validation.json",
);
const day74Baseline = readJson(
  "output-evidence/day74/day74-production-source-baseline.json",
);
if (
  day74Exit.status !== "PASS" ||
  day74Exit.releaseGate !== "PASS" ||
  day74Manifest.status !== "PASS" ||
  day74Exit.productDefects.openP0 !== 0 ||
  day74Exit.productDefects.openP1 !== 0
) {
  throw new Error("Day 74 is not a clean dependency for Day 75.");
}

const files = day74Baseline.files.map((file) => {
  const bytes = fs.readFileSync(path.join(root, file.path));
  return { path: file.path, bytes: bytes.length, sha256: sha256(bytes) };
});
const fingerprint = sha256(
  Buffer.from(
    files.map((file) => `${file.sha256} ${file.bytes} ${file.path}`).join("\n"),
  ),
);
if (fingerprint !== day74Baseline.sourceFingerprintSha256) {
  throw new Error("Production source drifted after Day 74.");
}

const exactBuild = day74Exit.exactBuild ?? readJson(
  "docs/management/gates/D73-EXIT-20260731.json",
).exactBuild;
const apkPath = path.join(root, exactBuild.path);
const apkBytes = fs.readFileSync(apkPath);
if (
  apkBytes.length !== exactBuild.bytes ||
  sha256(apkBytes) !== exactBuild.sha256
) {
  throw new Error("Stable Android build no longer matches the Day 72/74 contract.");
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
  day: 75,
  status: "FROZEN",
  capturedAt: openedAt,
  branch,
  head,
  sourceRoots: day74Baseline.sourceRoots,
  sourceFileCount: files.length,
  sourceFingerprintSha256: fingerprint,
  files,
};
const thresholds = {
  viewports: [
    { width: 360, height: 844 },
    { width: 390, height: 844 },
    { width: 412, height: 915 },
    { width: 430, height: 932 },
  ],
  textScales: [1, 1.3, 2],
  minimumTapTargetDp: 48,
  minimumNormalTextContrastRatio: 4.5,
  flutterOverflowCount: 0,
  coldStartSamples: 5,
  coldStartMedianMaxMs: 5000,
  coldStartSingleMaxMs: 8000,
  totalPssMaxKb: 524288,
  fatalAnrSignatureCount: 0,
  productionVulnerabilitiesAtHigh: 0,
  evidenceSecretFindings: 0,
};
const gate = {
  schemaVersion: 1,
  gateId: "D75-ENTRY-20260731",
  day: 75,
  lane: "TEST",
  status: "PASS",
  openedAt,
  objective:
    "Measure accessibility, responsive viewport, performance and security/privacy behavior on the stable Day 74 baseline without changing production source.",
  dependency: {
    exit: "docs/management/gates/D74-EXIT-20260731.json",
    status: day74Exit.status,
    releaseGate: day74Exit.releaseGate,
    manifestValidation: day74Manifest.status,
    openP0: day74Exit.productDefects.openP0,
    openP1: day74Exit.productDefects.openP1,
  },
  exactBuild,
  sourceBaseline: {
    path: "output-evidence/day75/day75-production-source-baseline.json",
    files: files.length,
    sha256: fingerprint,
  },
  thresholds,
  requiredEvidence: [
    "Flutter accessibility guidelines and 48dp target tests",
    "Deterministic viewport/golden matrix at 360/390/412/430",
    "Text-scale coverage through 2.0 with zero overflow",
    "Five API 35 cold starts and one steady-state PSS sample",
    "Backend auth/privacy tests and production dependency audit",
    "Fatal/ANR and credential-pattern scan",
    "Production-source freeze and final teardown",
  ],
  allowlist: [
    "scripts/ci/day75/**",
    "scripts/ci/final-cycle/**",
    "output-evidence/day75/**",
    "docs/qa/non-functional/day75/**",
    "docs/engineering/day75_nonfunctional_test_status.md",
    "docs/management/gates/D75-*.json",
    "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
    "Knowledge log/knowledge_16-44_31-07-2026.md",
  ],
  denylist: [
    "mobile/lib/**",
    "backend/src/**",
    "backend/prisma/**",
    "mobile/pubspec.lock",
    "backend/package-lock.json",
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
  ],
  stopConditions: [
    "Stop on any production-source drift.",
    "Do not update golden masters in the TEST lane.",
    "Preserve every first-run failure and classify product versus harness.",
    "Do not open Day 76 until D75 exit and evidence manifest are complete.",
    "Do not claim hosted iOS or VoiceOver evidence from Windows.",
  ],
  branch,
  head,
  iosVoiceOver: "G4C_OUT_OF_SCOPE",
};

fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(
  path.join(output, "day75-production-source-baseline.json"),
  `${JSON.stringify(baseline, null, 2)}\n`,
);
fs.writeFileSync(
  path.join(root, "docs", "management", "gates", "D75-ENTRY-20260731.json"),
  `${JSON.stringify(gate, null, 2)}\n`,
);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      sourceFiles: files.length,
      fingerprint,
      exactBuild,
      thresholds,
    },
    null,
    2,
  ),
);
