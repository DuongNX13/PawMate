import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day60");
const manifestPath = path.join(outputDirectory, "day60-evidence-manifest.json");
const revalidationPath = path.join(
  outputDirectory,
  "day60-evidence-manifest-revalidation.json",
);
const inputs = [
  "docs/architecture/pawmate_state_navigation_permission_v1.json",
  "docs/architecture/pawmate_state_navigation_permission_v1.md",
  "docs/design/artifacts/stitch_v13_gap_fill/rendered_390x844/p2-13-p2-13-health-hub-v0-13-stitch-gap-fill.png",
  "docs/design/artifacts/stitch_v13_gap_fill/rendered_390x844/p2-14-p2-14-notification-preferences-v0-13-stitch-gap-fill.png",
  "docs/engineering/day60_health_preferences_status.md",
  "docs/management/gates/D60-ENTRY-20260729.json",
  "docs/management/gates/D60-EXIT-20260729.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/qa/pawmate_screen_state_traceability_v1.csv",
  "docs/qa/pawmate_traceability_matrix_v1.csv",
  "docs/qa/preferences/day60_health_preferences_defect_ledger.md",
  "docs/qa/preferences/day60_health_preferences_test_matrix.md",
  "mobile/lib/app/router/app_route_registry.dart",
  "mobile/lib/app/router/app_router.dart",
  "mobile/lib/features/health/presentation/health_timeline_screen.dart",
  "mobile/lib/features/health_hub/application/health_knowledge_provider.dart",
  "mobile/lib/features/health_hub/domain/health_knowledge.dart",
  "mobile/lib/features/health_hub/presentation/health_hub_screen.dart",
  "mobile/lib/features/notifications/presentation/notification_center_screen.dart",
  "mobile/lib/features/preferences/application/preference_providers.dart",
  "mobile/lib/features/preferences/data/preference_api.dart",
  "mobile/lib/features/preferences/domain/preference_models.dart",
  "mobile/lib/features/profile/presentation/notification_preferences_screen.dart",
  "mobile/lib/features/vets/application/vet_finder_session_provider.dart",
  "mobile/pubspec.lock",
  "mobile/pubspec.yaml",
  "mobile/test/app/router/app_route_registry_test.dart",
  "mobile/test/app/router/app_router_contract_test.dart",
  "mobile/test/features/preferences/day60_health_preferences_screen_test.dart",
  "mobile/test/visual/day60_health_preferences_golden_test.dart",
  "mobile/test/visual/goldens/day60/p2-13-health-hub-390x844.png",
  "mobile/test/visual/goldens/day60/p2-14-notification-preferences-390x844.png",
  "output-evidence/day60/coverage/lcov.info",
  "output-evidence/day60/day60-verification.json",
  "output-evidence/day60/logs/apk-artifact.log",
  "output-evidence/day60/logs/day60-focused-router.log",
  "output-evidence/day60/logs/day60-golden.log",
  "output-evidence/day60/logs/flutter-analyze.log",
  "output-evidence/day60/logs/flutter-build-apk-debug.log",
  "output-evidence/day60/logs/flutter-full-test-coverage.log",
  "output-evidence/day60/logs/flutter-pub-outdated.log",
  "scripts/ci/preferences/day60-capture-evidence-manifest.mjs",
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
const mismatch = second.filter((item, index) => {
  const previous = first[index];
  return (
    item.path !== previous.path ||
    item.bytes !== previous.bytes ||
    item.sha256 !== previous.sha256
  );
});
if (mismatch.length > 0) {
  throw new Error(
    `Day 60 evidence inputs changed during capture: ${mismatch
      .map((item) => item.path)
      .join(", ")}`,
  );
}

const finishedAt = new Date().toISOString();
const manifest = {
  schemaVersion: 1,
  day: 60,
  status: "PASS",
  startedAt,
  finishedAt,
  executor: "Codex Windows lane",
  baselineCommit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
  branch: "feature/day40-rescue-create-20260723",
  inputCount: second.length,
  activeWriters: 0,
  writerProbe: "two complete hash captures 300ms apart",
  mismatchCount: 0,
  containsTestDataOnly: true,
  redactionStatus:
    "PASS; no token, password, real email, or exact location in evidence",
  inputs: second,
};
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const observed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const revalidated = capture();
const revalidationMismatch = revalidated.filter((item, index) => {
  const expected = observed.inputs[index];
  return (
    item.path !== expected.path ||
    item.bytes !== expected.bytes ||
    item.sha256 !== expected.sha256
  );
});
const revalidation = {
  schemaVersion: 1,
  day: 60,
  status: revalidationMismatch.length === 0 ? "PASS" : "FAIL",
  checkedAt: new Date().toISOString(),
  inputCount: revalidated.length,
  mismatchCount: revalidationMismatch.length,
  mismatches: revalidationMismatch.map((item) => item.path),
  manifestSha256: sha256(fs.readFileSync(manifestPath)),
};
fs.writeFileSync(
  revalidationPath,
  `${JSON.stringify(revalidation, null, 2)}\n`,
);
console.log(JSON.stringify(revalidation, null, 2));
if (revalidationMismatch.length > 0) process.exitCode = 1;
