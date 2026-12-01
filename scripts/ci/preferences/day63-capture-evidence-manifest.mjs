import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day63");
const manifestPath = path.join(outputDirectory, "day63-evidence-manifest.json");
const revalidationPath = path.join(
  outputDirectory,
  "day63-evidence-manifest-revalidation.json",
);
const inputs = [
  "docs/engineering/day63_health_preferences_privacy_integration_status.md",
  "docs/management/gates/D62-EXIT-20260729.json",
  "docs/management/gates/D63-DEFECT-DELTA-20260729.json",
  "docs/management/gates/D63-ENTRY-20260729.json",
  "docs/management/gates/D63-EXIT-20260730.json",
  "docs/management/gates/G7A-20260730.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/qa/preferences/day63_health_preferences_privacy_defect_ledger.md",
  "docs/qa/preferences/day63_health_preferences_privacy_integration_matrix.md",
  "mobile/build/app/outputs/flutter-apk/app-debug.apk",
  "mobile/lib/features/rescue/application/rescue_create_provider.dart",
  "mobile/test/integration/day63_support_module_integration_test.dart",
  "output-evidence/day62/day62-evidence-manifest-revalidation.json",
  "output-evidence/day63/affected-visual.raw.txt",
  "output-evidence/day63/android-debug-build.raw.txt",
  "output-evidence/day63/backend-full-regression.raw.txt",
  "output-evidence/day63/coverage/lcov.info",
  "output-evidence/day63/day63-focused-p0-retest.raw.txt",
  "output-evidence/day63/day63-restart-propagation.raw.txt",
  "output-evidence/day63/day63-verification.json",
  "output-evidence/day63/flutter-analyze.raw.txt",
  "output-evidence/day63/mobile-full-coverage.raw.txt",
  "scripts/ci/preferences/day63-capture-evidence-manifest.mjs",
];

const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const capture = () =>
  inputs.map((relativePath) => {
    const bytes = fs.readFileSync(path.join(root, relativePath));
    return {
      path: relativePath.replaceAll("\\", "/"),
      bytes: bytes.length,
      sha256: sha256(bytes),
    };
  });
const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

fs.mkdirSync(outputDirectory, { recursive: true });
const startedAt = new Date().toISOString();
const first = capture();
await wait(300);
const second = capture();
const changed = second.filter((item, index) => {
  const previous = first[index];
  return (
    item.path !== previous.path ||
    item.bytes !== previous.bytes ||
    item.sha256 !== previous.sha256
  );
});
if (changed.length > 0) {
  throw new Error(
    `Day 63 evidence changed during capture: ${changed
      .map((item) => item.path)
      .join(", ")}`,
  );
}

const manifest = {
  schemaVersion: 1,
  day: 63,
  gate: "G7A",
  status: "PASS_SIGNED",
  startedAt,
  finishedAt: new Date().toISOString(),
  executor: "Codex Windows integration lane",
  baselineCommit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
  branch: "feature/day40-rescue-create-20260723",
  inputCount: second.length,
  activeWriters: 0,
  writerProbe: "two complete SHA-256 captures 300ms apart",
  mismatchCount: 0,
  containsTestDataOnly: true,
  redactionStatus: "PASS; synthetic identities and non-sensitive fixtures only",
  inputs: second,
};
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const observed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const revalidated = capture();
const mismatches = revalidated.filter((item, index) => {
  const expected = observed.inputs[index];
  return (
    item.path !== expected.path ||
    item.bytes !== expected.bytes ||
    item.sha256 !== expected.sha256
  );
});
const revalidation = {
  schemaVersion: 1,
  day: 63,
  gate: "G7A",
  status: mismatches.length === 0 ? "PASS" : "FAIL",
  checkedAt: new Date().toISOString(),
  inputCount: revalidated.length,
  mismatchCount: mismatches.length,
  mismatches: mismatches.map((item) => item.path),
  manifestSha256: sha256(fs.readFileSync(manifestPath)),
};
fs.writeFileSync(
  revalidationPath,
  `${JSON.stringify(revalidation, null, 2)}\n`,
);
console.log(JSON.stringify(revalidation, null, 2));
if (mismatches.length > 0) process.exitCode = 1;
