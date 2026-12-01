import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.join(
  scriptDirectory,
  "day57-capture-evidence-manifest.mjs",
);
const expectedSourceSha256 =
  "645cbf5daa5a35b88f4933669cfdee4f8633dc85d668315ba8b775d52bd8baaf";
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const sourceBytes = fs.readFileSync(sourcePath);
const observedSourceSha256 = sha256(sourceBytes);
if (observedSourceSha256 !== expectedSourceSha256) {
  throw new Error(
    `Day 57 evidence capture drifted: expected ${expectedSourceSha256}, got ${observedSourceSha256}.`,
  );
}
let runtimeSource = sourceBytes
  .toString("utf8")
  .replaceAll("day57", "day58")
  .replaceAll("Day57", "Day58")
  .replaceAll("Day 57", "Day 58")
  .replaceAll("day: 57", "day: 58")
  .replaceAll("DAY57", "DAY58");
const inputs = [
  "docs/management/gates/D58-ENTRY-20260729.json",
  "docs/management/gates/D58-EXIT-20260729.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "output-evidence/day57/day57-evidence-manifest.json",
  "docs/engineering/day58_adoption_g6_signoff_status.md",
  "docs/qa/adoption-regression/day58_adoption_full_regression_report.md",
  "docs/qa/adoption-regression/day58_adoption_g6_gate_matrix.md",
  "docs/qa/adoption-regression/day58_adoption_known_issues.md",
  "output-evidence/day58/day58-verification.json",
  "output-evidence/day58/governance/day58-exact-change-boundary.json",
  "output-evidence/day58/logs/full-mobile.log",
  "output-evidence/day58/logs/full-backend.log",
  "output-evidence/day58/logs/adoption-focused-visual.log",
  "output-evidence/day58/logs/adoption-backend-focused.log",
  "output-evidence/day58/logs/day50-cloud-proof.log",
  "output-evidence/day58/logs/day51-cloud-proof.log",
  "output-evidence/day58/logs/cloud-cleanup-final.log",
  "output-evidence/day58/logs/full-analyze.log",
  "output-evidence/day58/logs/backend-build.log",
  "output-evidence/day58/logs/backend-lint.log",
  "output-evidence/day58/logs/prisma-validate.log",
  "output-evidence/day58/logs/production-audit.log",
  "output-evidence/day58/logs/android-build.log",
  "output-evidence/day58/logs/contract-stability.log",
  "output-evidence/day58/logs/adoption-source-integrity.log",
  "output-evidence/day58/android/apk-manifest.json",
  "output-evidence/day58/android/pawmate-day58-debug.apk",
  "output-evidence/day58/logs/owner-delta-audit.log",
  "output-evidence/day58/logs/owner-delta-generate.log",
  "output-evidence/day58/protected/approved-owner-delta-20260729.json",
  "output-evidence/day58/protected/protected-observed-before-owner-delta.json",
  "output-evidence/day58/protected/protected-verify-after-approved-owner-delta.json",
  "scripts/ci/adoption-ui/day58-capture-evidence-manifest.mjs",
  "scripts/ci/adoption-ui/day58-generate-owner-delta.mjs",
  "scripts/ci/adoption-ui/day58-owner-delta-contract.json"
];
runtimeSource = runtimeSource.replace(
  /const inputs = \[[\s\S]*?\];/,
  `const inputs = ${JSON.stringify(inputs, null, 2)};`,
);
const declaration =
  "const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));";
runtimeSource = runtimeSource.replace(
  declaration,
  `const scriptDirectory = ${JSON.stringify(scriptDirectory)};`,
);
const temporaryDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), "pawmate-day58-evidence-"),
);
const temporaryScript = path.join(
  temporaryDirectory,
  "day58-capture-evidence-manifest.runtime.mjs",
);
try {
  fs.writeFileSync(temporaryScript, runtimeSource, "utf8");
  const result = spawnSync(process.execPath, [temporaryScript], {
    cwd: path.resolve(scriptDirectory, "../../.."),
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}
