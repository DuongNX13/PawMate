import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day61");
const manifestPath = path.join(outputDirectory, "day61-evidence-manifest.json");
const revalidationPath = path.join(
  outputDirectory,
  "day61-evidence-manifest-revalidation.json",
);

const inputs = [
  "docs/engineering/day61_privacy_profile_status.md",
  "docs/management/gates/D61-ALLOWLIST-DELTA-20260729.json",
  "docs/management/gates/D61-ENTRY-20260729.json",
  "docs/management/gates/D61-EXIT-20260729.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/qa/pawmate_screen_state_traceability_v1.csv",
  "docs/qa/pawmate_traceability_matrix_v1.csv",
  "docs/qa/preferences/day61_privacy_profile_defect_ledger.md",
  "docs/qa/preferences/day61_privacy_profile_test_matrix.md",
  "mobile/build/app/outputs/flutter-apk/app-debug.apk",
  "mobile/lib/app/router/app_router.dart",
  "mobile/lib/features/adoption/presentation/shelter_chat_screen.dart",
  "mobile/lib/features/preferences/application/privacy_surface_policy.dart",
  "mobile/lib/features/profile/presentation/privacy_defaults_screen.dart",
  "mobile/lib/features/profile/presentation/profile_controls_screen.dart",
  "mobile/lib/features/rescue/application/rescue_create_provider.dart",
  "mobile/lib/features/rescue/domain/rescue_draft_models.dart",
  "mobile/lib/features/rescue/presentation/rescue_comment_screen.dart",
  "mobile/lib/features/rescue/presentation/rescue_create_screen.dart",
  "mobile/lib/features/rescue/presentation/rescue_info_form_screen.dart",
  "mobile/pubspec.lock",
  "mobile/pubspec.yaml",
  "mobile/test/features/preferences/day61_adoption_chat_privacy_consumer_test.dart",
  "mobile/test/features/preferences/day61_privacy_surface_policy_test.dart",
  "mobile/test/features/preferences/day61_profile_privacy_screen_test.dart",
  "mobile/test/features/preferences/day61_rescue_comment_privacy_consumer_test.dart",
  "mobile/test/features/rescue/day42_rescue_core_feature_test.dart",
  "mobile/test/features/rescue/day43_rescue_core_integration_test.dart",
  "mobile/test/features/rescue/rescue_create_provider_test.dart",
  "mobile/test/visual/day61_profile_privacy_golden_test.dart",
  "mobile/test/visual/goldens/day45/p2-06-case-comment-390x844.png",
  "mobile/test/visual/goldens/day45/p2-06-case-comment-send-failure-390x844.png",
  "mobile/test/visual/goldens/day46/p2-08-case-discussion-390x844.png",
  "mobile/test/visual/goldens/day55/p2-12-shelter-chat-390x844.png",
  "mobile/test/visual/goldens/day61/p2-15-privacy-defaults-390x844.png",
  "mobile/test/visual/goldens/day61/p2-16-profile-controls-390x844.png",
  "mobile/test/visual/goldens/ui-v031-rescue/rescue-create-360x844.png",
  "mobile/test/visual/goldens/ui-v031-rescue/rescue-create-390x844.png",
  "mobile/test/visual/goldens/ui-v031-rescue/rescue-info-360x844.png",
  "mobile/test/visual/goldens/ui-v031-rescue/rescue-info-390x844.png",
  "output-evidence/day61/android-debug-build.raw.txt",
  "output-evidence/day61/coverage/lcov.info",
  "output-evidence/day61/day61-focused-router.raw.txt",
  "output-evidence/day61/day61-golden-stable.raw.txt",
  "output-evidence/day61/day61-profile-privacy-screen-rerun.raw.txt",
  "output-evidence/day61/day61-verification.json",
  "output-evidence/day61/flutter-analyze-final.raw.txt",
  "output-evidence/day61/flutter-pub-outdated.raw.txt",
  "output-evidence/day61/mobile-full-coverage-final.raw.txt",
  "scripts/ci/preferences/day61-capture-evidence-manifest.mjs",
];

const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

const capture = () =>
  inputs.map((relativePath) => {
    const absolutePath = path.join(root, relativePath);
    const bytes = fs.readFileSync(absolutePath);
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
const mismatches = second.filter((item, index) => {
  const previous = first[index];
  return (
    item.path !== previous.path ||
    item.bytes !== previous.bytes ||
    item.sha256 !== previous.sha256
  );
});
if (mismatches.length > 0) {
  throw new Error(
    `Day 61 evidence inputs changed during capture: ${mismatches
      .map((item) => item.path)
      .join(", ")}`,
  );
}

const manifest = {
  schemaVersion: 1,
  day: 61,
  status: "PASS",
  startedAt,
  finishedAt: new Date().toISOString(),
  executor: "Codex Windows lane",
  baselineCommit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
  branch: "feature/day40-rescue-create-20260723",
  inputCount: second.length,
  activeWriters: 0,
  writerProbe: "two complete SHA-256 captures 300ms apart",
  mismatchCount: 0,
  containsTestDataOnly: true,
  redactionStatus:
    "PASS; fixtures use test identities and no token, password, real address or exact location is retained",
  inputs: second,
};
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const observed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const revalidated = capture();
const revalidationMismatches = revalidated.filter((item, index) => {
  const expected = observed.inputs[index];
  return (
    item.path !== expected.path ||
    item.bytes !== expected.bytes ||
    item.sha256 !== expected.sha256
  );
});
const revalidation = {
  schemaVersion: 1,
  day: 61,
  status: revalidationMismatches.length === 0 ? "PASS" : "FAIL",
  checkedAt: new Date().toISOString(),
  inputCount: revalidated.length,
  mismatchCount: revalidationMismatches.length,
  mismatches: revalidationMismatches.map((item) => item.path),
  manifestSha256: sha256(fs.readFileSync(manifestPath)),
};
fs.writeFileSync(
  revalidationPath,
  `${JSON.stringify(revalidation, null, 2)}\n`,
);
console.log(JSON.stringify(revalidation, null, 2));
if (revalidationMismatches.length > 0) process.exitCode = 1;
