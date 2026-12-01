import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const output = path.join(root, "output-evidence", "day74");
const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const day73Exit = readJson("docs/management/gates/D73-EXIT-20260731.json");
const day73Manifest = readJson(
  "output-evidence/day73/day73-evidence-manifest-validation.json",
);
const day73Matrix = readJson(
  "output-evidence/day73/day73-impact-execution-matrix.json",
);
const day73Baseline = readJson(
  "output-evidence/day73/day73-production-source-baseline.json",
);
if (
  day73Exit.status !== "PASS" ||
  day73Exit.releaseGate !== "PASS" ||
  day73Manifest.status !== "PASS" ||
  day73Matrix.status !== "PASS" ||
  day73Matrix.counts.pass !== 50 ||
  day73Exit.openDefects.P0 !== 0 ||
  day73Exit.openDefects.P1 !== 0
) {
  throw new Error("Day 73 is not a clean dependency for Day 74.");
}
const files = day73Baseline.files.map((file) => {
  const bytes = fs.readFileSync(path.join(root, file.path));
  return { path: file.path, bytes: bytes.length, sha256: sha256(bytes) };
});
const fingerprint = sha256(
  Buffer.from(
    files.map((file) => `${file.sha256} ${file.bytes} ${file.path}`).join("\n"),
  ),
);
if (fingerprint !== day73Baseline.sourceFingerprintSha256) {
  throw new Error("Production source drifted after Day 73.");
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
  day: 74,
  status: "FROZEN",
  capturedAt: openedAt,
  branch,
  head,
  sourceRoots: day73Baseline.sourceRoots,
  sourceFileCount: files.length,
  sourceFingerprintSha256: fingerprint,
  files,
};
const gate = {
  schemaVersion: 1,
  gateId: "D74-ENTRY-20260731",
  day: 74,
  lane: "FIX/INTEGRATION",
  status: "PASS",
  openedAt,
  objective:
    "Reconcile the closed Day 73 harness/test-data blockers and rerun four critical cross-phase journeys without introducing a product fix.",
  dependency: {
    exit: "docs/management/gates/D73-EXIT-20260731.json",
    status: day73Exit.status,
    releaseGate: day73Exit.releaseGate,
    impactMatrix: "50/50 PASS",
    manifestValidation: day73Manifest.status,
  },
  defectScope: {
    productDefects: 0,
    closedHarnessBlockers: day73Exit.closedHarnessBlockers,
    mode: "NO_PRODUCT_SOURCE_CHANGE_RECONCILIATION",
  },
  sourceBaseline: {
    path: "output-evidence/day74/day74-production-source-baseline.json",
    files: files.length,
    sha256: fingerprint,
  },
  exactBuild: day73Exit.exactBuild,
  allowlist: [
    "scripts/ci/day74/**",
    "scripts/ci/final-cycle/**",
    "output-evidence/day74/**",
    "docs/qa/cross-phase/day74/**",
    "docs/engineering/day74_cross_phase_fix_verify_status.md",
    "docs/management/gates/D74-*.json",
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
  ],
  requiredCriticalJourneys: [
    "Auth -> Home -> Pet -> Profile",
    "Selected pet -> Health persistence",
    "Rescue conflict recovery",
    "Home -> Adoption -> ST-20 -> recovery",
  ],
  stopConditions: [
    "Stop on any production-source drift.",
    "Stop if any of the four critical journeys fails.",
    "Restore synthetic DB state before exit.",
    "Do not open Day 75 until D74 exit and manifest validation PASS.",
  ],
  branch,
  head,
  iosVoiceOver: "G4C_OUT_OF_SCOPE",
};
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(
  path.join(output, "day74-production-source-baseline.json"),
  `${JSON.stringify(baseline, null, 2)}\n`,
);
fs.writeFileSync(
  path.join(root, "docs", "management", "gates", "D74-ENTRY-20260731.json"),
  `${JSON.stringify(gate, null, 2)}\n`,
);
console.log(
  JSON.stringify(
    { status: "PASS", sourceFiles: files.length, fingerprint, exactBuild: gate.exactBuild },
    null,
    2,
  ),
);
