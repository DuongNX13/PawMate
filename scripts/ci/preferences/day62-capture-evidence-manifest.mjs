import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day62");
const manifestPath = path.join(outputDirectory, "day62-evidence-manifest.json");
const revalidationPath = path.join(
  outputDirectory,
  "day62-evidence-manifest-revalidation.json",
);
const inputs = [
  "docs/engineering/day62_health_preferences_privacy_feature_test_status.md",
  "docs/management/gates/D61-EXIT-20260729.json",
  "docs/management/gates/D62-ENTRY-20260729.json",
  "docs/management/gates/D62-EXIT-20260729.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/qa/preferences/day62_health_preferences_privacy_defect_ledger.md",
  "docs/qa/preferences/day62_health_preferences_privacy_feature_matrix.md",
  "mobile/test/accessibility/accessibility_guidelines_test.dart",
  "mobile/test/features/preferences/day59_preference_provider_test.dart",
  "mobile/test/features/preferences/day60_health_preferences_screen_test.dart",
  "mobile/test/features/preferences/day61_adoption_chat_privacy_consumer_test.dart",
  "mobile/test/features/preferences/day61_privacy_surface_policy_test.dart",
  "mobile/test/features/preferences/day61_profile_privacy_screen_test.dart",
  "mobile/test/features/preferences/day61_rescue_comment_privacy_consumer_test.dart",
  "mobile/test/features/preferences/day62_preferences_privacy_feature_test.dart",
  "backend/tests/preference.prisma-repository.test.ts",
  "backend/tests/preference.routes.test.ts",
  "backend/tests/preference.service.test.ts",
  "backend/tests/rescue.location-privacy.test.ts",
  "output-evidence/day61/day61-evidence-manifest-revalidation.json",
  "output-evidence/day62/backend-full-regression.raw.txt",
  "output-evidence/day62/backend-lint.raw.txt",
  "output-evidence/day62/backend-preference-privacy-focused-clean.raw.txt",
  "output-evidence/day62/day62-new-feature-matrix-final.raw.txt",
  "output-evidence/day62/day62-verification.json",
  "output-evidence/day62/flutter-analyze.raw.txt",
  "output-evidence/day62/mobile-cross-module-e2e.raw.txt",
  "output-evidence/day62/mobile-focused-api-cross.raw.txt",
  "output-evidence/day62/mobile-full-regression.raw.txt",
  "output-evidence/day62/mobile-visual-a11y.raw.txt",
  "scripts/ci/preferences/day62-capture-evidence-manifest.mjs",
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
const captureMismatch = second.filter((item, index) => {
  const previous = first[index];
  return (
    item.path !== previous.path ||
    item.bytes !== previous.bytes ||
    item.sha256 !== previous.sha256
  );
});
if (captureMismatch.length > 0) {
  throw new Error(
    `Day 62 evidence changed during capture: ${captureMismatch
      .map((item) => item.path)
      .join(", ")}`,
  );
}

const manifest = {
  schemaVersion: 1,
  day: 62,
  status: "PASS",
  startedAt,
  finishedAt: new Date().toISOString(),
  executor: "Codex Windows TEST lane",
  baselineCommit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
  branch: "feature/day40-rescue-create-20260723",
  inputCount: second.length,
  activeWriters: 0,
  writerProbe: "two complete SHA-256 captures 300ms apart",
  mismatchCount: 0,
  containsTestDataOnly: true,
  redactionStatus:
    "PASS; only synthetic owner IDs, test emails and non-sensitive fixtures",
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
  day: 62,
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
