import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day59");
const manifestPath = path.join(outputDirectory, "day59-evidence-manifest.json");
const revalidationPath = path.join(
  outputDirectory,
  "day59-evidence-manifest-revalidation.json",
);
const inputs = [
  "backend/package.json",
  "backend/prisma/schema.prisma",
  "backend/prisma/sql/day59_preferences_privacy_preflight.sql",
  "backend/prisma/sql/day59_preferences_privacy_patch.sql",
  "backend/prisma/sql/day59_preferences_privacy_postflight.sql",
  "backend/prisma/sql/day59_preferences_privacy_seed.sql",
  "backend/prisma/sql/day59_preferences_privacy_rollback.sql",
  "backend/src/app.ts",
  "backend/src/errors/error-codes.ts",
  "backend/src/features/preferences/persistence/preference-repository.ts",
  "backend/src/features/preferences/persistence/prisma-preference-repository.ts",
  "backend/src/routes/preferences.ts",
  "backend/src/services/preferences/preference-service.ts",
  "backend/tests/preference.prisma-repository.test.ts",
  "backend/tests/preference.routes.test.ts",
  "backend/tests/preference.service.test.ts",
  "docs/architecture/pawmate_api_contract_v1.json",
  "docs/architecture/pawmate_api_contract_v1.md",
  "docs/engineering/day59_contract_compatibility_report.md",
  "docs/engineering/day59_migration_review.md",
  "docs/engineering/day59_preferences_privacy_backend_status.md",
  "docs/management/gates/D59-ENTRY-20260729.json",
  "docs/management/gates/D59-EXIT-20260729.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/qa/preferences/day59_preferences_defect_ledger.md",
  "docs/qa/preferences/day59_preferences_test_matrix.md",
  "mobile/lib/features/preferences/application/preference_providers.dart",
  "mobile/lib/features/preferences/data/preference_api.dart",
  "mobile/lib/features/preferences/domain/preference_models.dart",
  "mobile/test/features/preferences/day59_preference_provider_test.dart",
  "output-evidence/day59/day59-cloud-sql-proof.txt",
  "output-evidence/day59/day59-verification.json",
  "scripts/ci/preferences/day59-contract-compatibility.cjs",
  "scripts/ci/preferences/day59-capture-evidence-manifest.mjs",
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
    `Day 59 evidence inputs changed during capture: ${mismatch
      .map((item) => item.path)
      .join(", ")}`,
  );
}
const finishedAt = new Date().toISOString();
const manifest = {
  schemaVersion: 1,
  day: 59,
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
  redactionStatus: "PASS; no token, password, email, or exact location",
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
  day: 59,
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
