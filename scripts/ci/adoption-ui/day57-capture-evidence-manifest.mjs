import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.join(
  scriptDirectory,
  "day56-capture-evidence-manifest.mjs",
);
const expectedSourceSha256 =
  "c4002892241d7edba223cab78618d32af6de1707c6a0059691f3404229809788";
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const sourceBytes = fs.readFileSync(sourcePath);
const observedSourceSha256 = sha256(sourceBytes);
if (observedSourceSha256 !== expectedSourceSha256) {
  throw new Error(
    `Day 56 evidence capture drifted: expected ${expectedSourceSha256}, got ${observedSourceSha256}.`,
  );
}

let runtimeSource = sourceBytes
  .toString("utf8")
  .replaceAll("day56", "day57")
  .replaceAll("Day56", "Day57")
  .replaceAll("Day 56", "Day 57")
  .replaceAll("day: 56", "day: 57")
  .replaceAll("DAY56", "DAY57");
const inputs = [
  "docs/management/gates/D57-ENTRY-20260728.json",
  "docs/management/gates/D57-EXIT-20260729.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "output-evidence/day56/day56-evidence-manifest.json",
  "docs/engineering/day57_adoption_fix_verify_integration_status.md",
  "docs/qa/adoption-ui/day57_adoption_integration_defects.md",
  "docs/qa/adoption-ui/day57_adoption_integration_matrix.md",
  "docs/qa/adoption-ui/day57_adoption_integration_report.md",
  "output-evidence/day57/day57-verification.json",
  "output-evidence/day57/governance/day57-exact-change-boundary.json",
  "output-evidence/day57/logs/full-mobile.log",
  "output-evidence/day57/logs/full-backend.log",
  "output-evidence/day57/logs/focused-backend-stateful.log",
  "output-evidence/day57/logs/full-analyze.log",
  "output-evidence/day57/logs/affected-cross-impact-visual.log",
  "output-evidence/day57/logs/contract-stability.log",
  "output-evidence/day57/logs/adoption-source-integrity.log",
  "output-evidence/day57/logs/owner-delta-audit.log",
  "output-evidence/day57/logs/owner-delta-generate.log",
  "output-evidence/day57/protected/approved-owner-delta-20260729.json",
  "output-evidence/day57/protected/protected-observed-before-owner-delta.json",
  "output-evidence/day57/protected/protected-verify-after-approved-owner-delta.json",
  "scripts/ci/adoption-ui/day57-capture-evidence-manifest.mjs",
  "scripts/ci/adoption-ui/day57-generate-owner-delta.mjs",
  "scripts/ci/adoption-ui/day57-owner-delta-contract.json"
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
  path.join(os.tmpdir(), "pawmate-day57-evidence-"),
);
const temporaryScript = path.join(
  temporaryDirectory,
  "day57-capture-evidence-manifest.runtime.mjs",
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
