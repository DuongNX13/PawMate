/* eslint-disable no-console */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, "../../..");
const manifestPath = path.join(repoRoot, "output-evidence/day52/manifest.json");

const repoInputs = [
  "backend/scripts/day52-adoption-cloud-cleanup-proof.ts",
  "backend/tests/adoption-backend.feature.test.ts",
  "backend/tests/helpers/adoption-backend-feature-harness.ts",
  "backend/tsconfig.eslint.json",
  "docs/engineering/day52_adoption_backend_feature_test_status.md",
  "docs/management/gates/D52-ENTRY-20260728.json",
  "docs/management/gates/D52-EXIT-20260728.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/qa/adoption-backend/day52_adoption_backend_defect_ledger.md",
  "docs/qa/adoption-backend/day52_adoption_backend_feature_test_report.md",
  "docs/qa/adoption-backend/day52_adoption_backend_test_matrix.md",
  "output-evidence/day52/day52-verification.json",
  "output-evidence/day52/protected/approved-owner-delta-20260728.json",
  "output-evidence/day52/protected/protected-observed-before-owner-delta.json",
  "output-evidence/day52/protected/protected-verify-after-approved-owner-delta.json",
  "scripts/ci/adoption-backend/capture-day52-evidence-manifest.mjs",
  "scripts/ci/adoption-backend/generate-adoption-backend-owner-delta.mjs",
];

const externalDirectory = "C:/Users/duongnx/.codex/output-evidence";
const externalInputs = [
  "codex-rtk-safe-20260728-084017-c580ba9d.raw.txt",
  "codex-rtk-safe-20260728-084033-fea86b17.raw.txt",
  "codex-rtk-safe-20260728-085022-ec3237f0.raw.txt",
  "codex-rtk-safe-20260728-085044-83bfb012.raw.txt",
  "codex-rtk-safe-20260728-085106-4e81c073.raw.txt",
  "codex-rtk-safe-20260728-085252-37a35d80.raw.txt",
  "codex-rtk-safe-20260728-085414-1a34c0b9.raw.txt",
  "codex-rtk-safe-20260728-085542-c681364b.raw.txt",
  "codex-rtk-safe-20260728-085841-6b6c985e.raw.txt",
  "codex-rtk-safe-20260728-085858-5cd97b5a.raw.txt",
  "codex-rtk-safe-20260728-090024-b1c0fb7f.raw.txt",
  "codex-rtk-safe-20260728-090111-b4fd1835.raw.txt",
  "codex-rtk-safe-20260728-090242-724e06dd.raw.txt",
  "codex-rtk-safe-20260728-090300-ecae5431.raw.txt",
  "codex-rtk-safe-20260728-090312-14842023.raw.txt",
  "codex-rtk-safe-20260728-090326-3d4533cd.raw.txt",
  "codex-rtk-safe-20260728-090648-c06c8023.raw.txt",
  "codex-rtk-safe-20260728-090657-16183670.raw.txt",
  "codex-rtk-safe-20260728-090705-f3a0bf7a.raw.txt",
  "codex-rtk-safe-20260728-090716-562417af.raw.txt",
  "codex-rtk-safe-20260728-090744-ce99a994.raw.txt",
  "codex-rtk-safe-20260728-091139-57880322.raw.txt",
  "codex-rtk-safe-20260728-091146-553f661d.raw.txt",
  "codex-rtk-safe-20260728-091159-05e10686.raw.txt",
  "codex-rtk-safe-20260728-091334-f9dad3b4.raw.txt",
  "codex-rtk-safe-20260728-091645-0ab06770.raw.txt",
  "codex-rtk-safe-20260728-091704-0cd44145.raw.txt",
];

const sha256 = (filePath) =>
  crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

const capture = (kind, displayPath, absolutePath) => {
  const stats = fs.statSync(absolutePath);
  return {
    kind,
    path: displayPath.replaceAll("\\", "/"),
    bytes: stats.size,
    sha256: sha256(absolutePath),
  };
};

const inputs = [
  ...repoInputs.map((relativePath) =>
    capture("repo", relativePath, path.join(repoRoot, relativePath)),
  ),
  ...externalInputs.map((fileName) => {
    const absolutePath = path.join(externalDirectory, fileName);
    return capture("external-raw", absolutePath, absolutePath);
  }),
];

const manifest = {
  schemaVersion: 1,
  kind: "pawmate-day52-evidence-manifest",
  day: 52,
  status: "PASS",
  capturedAt: new Date().toISOString(),
  branch: "feature/day40-rescue-create-20260723",
  commit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
  containsTestDataOnly: true,
  redactionStatus: "NO_SECRET_FIELDS_INCLUDED",
  inputs,
};

fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
fs.writeFileSync(
  manifestPath,
  `${JSON.stringify(manifest, null, 2)}\n`,
  "utf8",
);

const mismatches = inputs.filter((input) => {
  const absolutePath =
    input.kind === "repo"
      ? path.join(repoRoot, input.path)
      : path.normalize(input.path);
  return (
    !fs.existsSync(absolutePath) ||
    fs.statSync(absolutePath).size !== input.bytes ||
    sha256(absolutePath) !== input.sha256
  );
});

if (mismatches.length !== 0) {
  throw new Error(
    `DAY52_EVIDENCE_MANIFEST_STALE: ${mismatches.map((item) => item.path).join(", ")}`,
  );
}

JSON.parse(fs.readFileSync(manifestPath, "utf8"));
console.log(
  JSON.stringify({
    verdict: "DAY52_EVIDENCE_MANIFEST_PASS",
    inputs: inputs.length,
    mismatches: 0,
    manifest: path.relative(repoRoot, manifestPath).replaceAll("\\", "/"),
    manifestBytes: fs.statSync(manifestPath).size,
    manifestSha256: sha256(manifestPath),
  }),
);
