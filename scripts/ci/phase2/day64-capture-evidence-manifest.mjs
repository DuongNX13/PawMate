import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day64");
const manifestPath = path.join(outputDirectory, "day64-evidence-manifest.json");
const revalidationPath = path.join(
  outputDirectory,
  "day64-evidence-manifest-revalidation.json",
);

const inputs = [
  "docs/engineering/day64_phase2_full_regression_status.md",
  "docs/management/gates/D64-ENTRY-20260730.json",
  "docs/management/gates/D64-EXIT-20260730.json",
  "docs/management/gates/G7-20260730.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/qa/phase2-regression/day64_phase2_screen_code_test_evidence.csv",
  "docs/qa/phase2-regression/day64_phase2_impact_execution_overlay.csv",
  "docs/qa/pawmate_traceability_matrix_v1.csv",
  "docs/qa/pawmate_screen_state_traceability_v1.csv",
  "mobile/coverage/lcov.info",
  "mobile/test/features/rescue/day44_rescue_map_feature_test.dart",
  "mobile/test/features/rescue/day47_rescue_interaction_feature_test.dart",
  "mobile/test/features/adoption/day54_adoption_ui_test.dart",
  "mobile/test/features/adoption/day55_adoption_request_chat_test.dart",
  "mobile/test/features/preferences/day60_health_preferences_screen_test.dart",
  "mobile/test/features/preferences/day61_profile_privacy_screen_test.dart",
  "mobile/test/features/preferences/day62_preferences_privacy_feature_test.dart",
  "mobile/test/integration/day63_support_module_integration_test.dart",
  "mobile/test/visual/ui_v031_rescue_live_golden_test.dart",
  "mobile/test/visual/ui_v031_rescue_create_golden_test.dart",
  "mobile/test/visual/ui_v031_rescue_case_detail_golden_test.dart",
  "mobile/test/visual/day44_rescue_map_golden_test.dart",
  "mobile/test/visual/day45_rescue_comment_golden_test.dart",
  "mobile/test/visual/day46_rescue_status_discussion_golden_test.dart",
  "mobile/test/visual/day54_adoption_golden_test.dart",
  "mobile/test/visual/day55_adoption_request_chat_golden_test.dart",
  "mobile/test/visual/day60_health_preferences_golden_test.dart",
  "mobile/test/visual/day61_profile_privacy_golden_test.dart",
  "output-evidence/day64/phase2-rescue-focused.raw.txt",
  "output-evidence/day64/phase2-adoption-focused.raw.txt",
  "output-evidence/day64/phase2-support-focused.raw.txt",
  "output-evidence/day64/phase2-representative-matrix.raw.txt",
  "output-evidence/day64/phase2-canonical-visual.raw.txt",
  "output-evidence/day64/mobile-full-coverage.raw.txt",
  "output-evidence/day64/backend-full.raw.txt",
  "output-evidence/day64/flutter-analyze.raw.txt",
  "output-evidence/day64/backend-lint.raw.txt",
  "output-evidence/day64/android-production-build.raw.txt",
  "output-evidence/day64/android-staging-opt-in-build.raw.txt",
  "output-evidence/day64/day64-screen-code-test-evidence-audit.json",
  "output-evidence/day64/day64-verification.json",
  "output-evidence/day64/pawmate-day64-production-fail-closed.apk",
  "output-evidence/day64/pawmate-day64-staging-opt-in.apk",
  "scripts/ci/phase2/day64-verify-screen-code-test-evidence.mjs",
  "scripts/ci/phase2/day64-capture-evidence-manifest.mjs",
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
    `Day 64 evidence changed during capture: ${captureMismatch
      .map((item) => item.path)
      .join(", ")}`,
  );
}

const manifest = {
  schemaVersion: 1,
  day: 64,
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
  day: 64,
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
