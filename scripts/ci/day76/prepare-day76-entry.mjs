import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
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

const day75Exit = readJson("docs/management/gates/D75-EXIT-20260731.json");
const day75Manifest = readJson(
  "output-evidence/day75/day75-evidence-manifest-validation.json",
);
const day75Baseline = readJson(
  "output-evidence/day75/day75-production-source-baseline.json",
);
const day75Entry = readJson("docs/management/gates/D75-ENTRY-20260731.json");
if (
  day75Exit.status !== "PASS" ||
  day75Exit.releaseGate !== "PASS" ||
  day75Manifest.status !== "PASS" ||
  day75Exit.openDefects.P0 !== 0 ||
  day75Exit.openDefects.P1 !== 0 ||
  day75Exit.openDefects.P2 !== 0
) {
  throw new Error("Day 75 is not a clean dependency for Day 76.");
}
const files = day75Baseline.files.map((file) => {
  const bytes = fs.readFileSync(path.join(root, file.path));
  return { path: file.path, bytes: bytes.length, sha256: sha256(bytes) };
});
const fingerprint = sha256(
  Buffer.from(
    files.map((file) => `${file.sha256} ${file.bytes} ${file.path}`).join("\n"),
  ),
);
if (fingerprint !== day75Baseline.sourceFingerprintSha256) {
  throw new Error("Production source drifted after Day 75.");
}
const apkPath = path.join(root, day75Entry.exactBuild.path);
const apkBytes = fs.readFileSync(apkPath);
if (
  apkBytes.length !== day75Entry.exactBuild.bytes ||
  sha256(apkBytes) !== day75Entry.exactBuild.sha256
) {
  throw new Error("Day 76 exact APK contract failed.");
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
  day: 76,
  status: "FROZEN",
  capturedAt: openedAt,
  branch,
  head,
  sourceRoots: day75Baseline.sourceRoots,
  sourceFileCount: files.length,
  sourceFingerprintSha256: fingerprint,
  files,
};
const gate = {
  schemaVersion: 1,
  gateId: "D76-ENTRY-20260731",
  day: 76,
  lane: "FIX/INTEGRATION",
  status: "PASS",
  openedAt,
  objective:
    "Reconcile Day 75 non-functional evidence, verify both closed harness blockers and rerun affected suites plus Android smoke without a product change.",
  dependency: {
    exit: "docs/management/gates/D75-EXIT-20260731.json",
    status: day75Exit.status,
    releaseGate: day75Exit.releaseGate,
    manifestValidation: day75Manifest.status,
    openDefects: day75Exit.openDefects,
  },
  defectScope: {
    productDefects: 0,
    mode: "NO_PRODUCT_SOURCE_CHANGE_RECONCILIATION",
    closedHarnessBlockers: day75Exit.closedHarnessBlockers,
  },
  exactBuild: day75Entry.exactBuild,
  inheritedThresholds: day75Entry.thresholds,
  sourceBaseline: {
    path: "output-evidence/day76/day76-production-source-baseline.json",
    files: files.length,
    sha256: fingerprint,
  },
  allowlist: [
    "scripts/ci/day76/**",
    "scripts/ci/final-cycle/**",
    "output-evidence/day76/**",
    "docs/qa/non-functional/day76/**",
    "docs/engineering/day76_nonfunctional_fix_retest_status.md",
    "docs/management/gates/D76-*.json",
    "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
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
    "output-evidence/day75/**",
  ],
  requiredVerification: [
    "Repository-native Prisma wrapper PASS",
    "Accessibility/responsive/golden suites PASS",
    "Auth/privacy/security suites and production audit PASS",
    "Fresh API 35 exact-APK smoke, PSS and logcat sanity PASS",
    "Production-source drift and DB drift equal zero",
  ],
  stopConditions: [
    "Stop on production-source drift.",
    "Stop if either Day 75 harness correction is not reproducible.",
    "Do not open Day 77 until D76 exit and manifest validation PASS.",
  ],
  branch,
  head,
  iosVoiceOver: "G4C_OUT_OF_SCOPE",
};
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(
  path.join(output, "day76-production-source-baseline.json"),
  `${JSON.stringify(baseline, null, 2)}\n`,
);
fs.writeFileSync(
  path.join(root, "docs", "management", "gates", "D76-ENTRY-20260731.json"),
  `${JSON.stringify(gate, null, 2)}\n`,
);
console.log(
  JSON.stringify(
    {
      status: "PASS",
      sourceFiles: files.length,
      fingerprint,
      productDefects: 0,
      exactBuild: gate.exactBuild,
    },
    null,
    2,
  ),
);
