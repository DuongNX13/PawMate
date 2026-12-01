import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDirectory, "../../..");
const outputDirectory = path.join(root, "output-evidence", "day65");
const manifestPath = path.join(outputDirectory, "day65-evidence-manifest.json");
const revalidationPath = path.join(
  outputDirectory,
  "day65-evidence-manifest-revalidation.json",
);

const inputs = [
  "docs/qa/pawmate_android_test_cases_v1.xlsx",
  "docs/qa/day65_testcase_design_status.md",
  "docs/qa/test-data/day65_test_data_manifest.json",
  "docs/qa/test-data/day65_test_data_freeze.json",
  "docs/management/gates/D65-ENTRY-20260730.json",
  "docs/management/gates/D65-EXIT-20260730.json",
  "docs/management/gates/D65-ALLOWLIST-DELTA-20260730.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/product/srs_v031_day37_38_update_2026-07-22/PawMate_SRS_Phase1_22-07-2026_v1.1.xlsx",
  "docs/product/srs_v031_day37_38_update_2026-07-22/PawMate_SRS_Phase2_22-07-2026_v1.1.xlsx",
  "docs/qa/pawmate_traceability_matrix_v1.csv",
  "docs/qa/pawmate_screen_state_traceability_v1.csv",
  "docs/architecture/pawmate_state_navigation_permission_v1.json",
  "docs/management/gates/G7-20260730.json",
  "output-evidence/day64/day64-evidence-manifest-revalidation.json",
  "output-evidence/day65/day65-workbook-data.json",
  "output-evidence/day65/day65-workbook-verification.json",
  "output-evidence/day65/day65-denylist-mtime-audit.json",
  "output-evidence/day65/days61-65-gate-audit.json",
  "output-evidence/day65/officecli-validate.raw.txt",
  "output-evidence/day65/officecli-issues.raw.txt",
  "output-evidence/day65/officecli-outline.raw.txt",
  "output-evidence/day65/officecli-dashboard.raw.txt",
  "output-evidence/day65/officecli-visual-audit.json",
  "output-evidence/day65/workbook-preview.html",
  "output-evidence/day65/visual-native/01-dashboard.pdf",
  "output-evidence/day65/visual-native/01-dashboard.png",
  "output-evidence/day65/visual-native/02a-test-cases-core.pdf",
  "output-evidence/day65/visual-native/02a-test-cases-core.png",
  "output-evidence/day65/visual-native/02b-test-cases-execution.pdf",
  "output-evidence/day65/visual-native/02b-test-cases-execution.png",
  "output-evidence/day65/visual-native/03-req-inventory.pdf",
  "output-evidence/day65/visual-native/03-req-inventory.png",
  "output-evidence/day65/visual-native/04-traceability.pdf",
  "output-evidence/day65/visual-native/04-traceability.png",
  "output-evidence/day65/visual-native/05-screen-coverage.pdf",
  "output-evidence/day65/visual-native/05-screen-coverage.png",
  "output-evidence/day65/visual-native/06-test-data.pdf",
  "output-evidence/day65/visual-native/06-test-data.png",
  "output-evidence/day65/visual-native/07-execution-order.pdf",
  "output-evidence/day65/visual-native/07-execution-order.png",
  "output-evidence/day65/visual-native/08-sources.pdf",
  "output-evidence/day65/visual-native/08-sources.png",
  "scripts/ci/day65/build-day65-dataset.mjs",
  "scripts/ci/day65/build-day65-workbook.ps1",
  "scripts/ci/day65/export-day65-workbook-previews.ps1",
  "scripts/ci/day65/verify-day65-pack.ps1",
  "scripts/ci/day65/capture-day65-evidence-manifest.mjs",
];

const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

const capture = () =>
  inputs.map((relativePath) => {
    const absolutePath = path.join(root, relativePath);
    if (!fs.existsSync(absolutePath)) {
      throw new Error(`Missing Day 65 evidence input: ${relativePath}`);
    }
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
    `Day 65 evidence changed during capture: ${captureMismatch
      .map((item) => item.path)
      .join(", ")}`,
  );
}

const manifest = {
  schemaVersion: 1,
  day: 65,
  status: "PASS",
  startedAt,
  finishedAt: new Date().toISOString(),
  executor: "Codex Windows TEST_PREP lane",
  baselineCommit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
  branch: "feature/day40-rescue-create-20260723",
  inputCount: second.length,
  activeWriters: 0,
  writerProbe: "two complete SHA-256 captures 300ms apart",
  mismatchCount: 0,
  containsTestDataOnly: true,
  redactionStatus:
    "PASS; synthetic @pawmate.test identities and approximate/non-sensitive fixtures only",
  workbookSha256: second.find((item) =>
    item.path.endsWith("pawmate_android_test_cases_v1.xlsx"),
  ).sha256,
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
  day: 65,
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
