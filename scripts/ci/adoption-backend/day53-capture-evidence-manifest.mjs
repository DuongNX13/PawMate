import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, "../../..");
const manifestPath = path.join(repoRoot, "output-evidence/day53/manifest.json");

const repoInputs = [
  "backend/package-lock.json",
  "backend/prisma/schema.prisma",
  "backend/src/features/adoption/persistence/prisma-adoption-repository.ts",
  "backend/src/services/rescue/rescue-location-privacy.ts",
  "backend/tests/adoption-chat.routes.test.ts",
  "backend/tests/adoption-chat.service.test.ts",
  "backend/tests/adoption.persistence.contract.test.ts",
  "backend/tests/adoption.routes.test.ts",
  "backend/tests/adoption.service.test.ts",
  "backend/tests/day38.rescue.contract.test.ts",
  "backend/tests/helpers/adoption-chat-fixtures.ts",
  "backend/tests/rescue.location-privacy.test.ts",
  "backend/tests/rescue.persistence.integration.test.ts",
  "backend/tests/rescue.write.service.test.ts",
  "backend/prisma/sql/day50_adoption_foundation_patch.sql",
  "backend/prisma/sql/day50_adoption_postflight.sql",
  "backend/prisma/sql/day50_adoption_preflight.sql",
  "backend/prisma/sql/day50_adoption_rollback.sql",
  "backend/prisma/sql/day50_adoption_seed.sql",
  "backend/prisma/sql/day51_adoption_chat_monotonic_hardening.sql",
  "backend/prisma/sql/day51_adoption_chat_patch.sql",
  "backend/prisma/sql/day51_adoption_chat_postflight.sql",
  "backend/prisma/sql/day51_adoption_chat_preflight.sql",
  "backend/prisma/sql/day51_adoption_chat_rollback.sql",
  "backend/prisma/sql/day51_adoption_chat_seed.sql",
  "docs/architecture/day53_g6a_adoption_backend_decision_record.md",
  "docs/architecture/pawmate_api_contract_v1.json",
  "docs/engineering/day53_adoption_backend_fix_verify_g6a_status.md",
  "docs/engineering/phase2_route_data_contract.json",
  "docs/management/gates/D52-EXIT-20260728.json",
  "docs/management/gates/D53-ENTRY-20260728.json",
  "docs/management/gates/D53-EXIT-20260728.json",
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
  "docs/qa/adoption-backend/day53_adoption_backend_api_readiness_report.md",
  "docs/qa/adoption-backend/day53_adoption_backend_defect_ledger.md",
  "docs/qa/adoption-backend/day53_adoption_backend_g6a_gate_matrix.md",
  "docs/qa/adoption-backend/day53_g6a_exception_reconciliation_report.md",
  "output-evidence/day52/manifest.json",
  "output-evidence/day53/day53-verification.json",
  "output-evidence/day53/reconciliation/prettier-before/backend/src/features/adoption/persistence/prisma-adoption-repository.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/src/services/rescue/rescue-location-privacy.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/adoption-chat.routes.test.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/adoption-chat.service.test.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/adoption.persistence.contract.test.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/adoption.routes.test.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/adoption.service.test.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/day38.rescue.contract.test.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/helpers/adoption-chat-fixtures.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/rescue.location-privacy.test.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/rescue.persistence.integration.test.ts",
  "output-evidence/day53/reconciliation/prettier-before/backend/tests/rescue.write.service.test.ts",
  "output-evidence/day53/protected/approved-owner-delta-20260728.json",
  "output-evidence/day53/protected/protected-observed-before-owner-delta.json",
  "output-evidence/day53/protected/protected-verify-after-approved-owner-delta.json",
  "scripts/ci/adoption-backend/day53-capture-evidence-manifest.mjs",
  "scripts/ci/adoption-backend/day53-generate-owner-delta.mjs",
  "scripts/ci/adoption-backend/day53-verify-contract-stability.mjs",
];

const externalDirectory = "C:/Users/duongnx/.codex/output-evidence";
const externalInputs = [
  "codex-rtk-safe-20260728-092844-daf08aad.raw.txt",
  "codex-rtk-safe-20260728-092856-e8538aee.raw.txt",
  "codex-rtk-safe-20260728-092909-54c55872.raw.txt",
  "codex-rtk-safe-20260728-092926-4a267a85.raw.txt",
  "codex-rtk-safe-20260728-092934-0e7d790c.raw.txt",
  "codex-rtk-safe-20260728-092958-02202525.raw.txt",
  "codex-rtk-safe-20260728-093052-6d2b84a0.raw.txt",
  "codex-rtk-safe-20260728-093109-029791ab.raw.txt",
  "codex-rtk-safe-20260728-093109-167aa213.raw.txt",
  "codex-rtk-safe-20260728-093148-56812a79.raw.txt",
  "codex-rtk-safe-20260728-093151-a3642a1e.raw.txt",
  "codex-rtk-safe-20260728-093211-c928b132.raw.txt",
  "codex-rtk-safe-20260728-093215-0eacfb31.raw.txt",
  "codex-rtk-safe-20260728-093217-a4067ce9.raw.txt",
  "codex-rtk-safe-20260728-093443-185eb2ec.raw.txt",
  "codex-rtk-safe-20260728-093452-90f02a0d.raw.txt",
  "codex-rtk-safe-20260728-093500-87debc91.raw.txt",
  "codex-rtk-safe-20260728-093639-a7a05fe6.raw.txt",
  "codex-rtk-safe-20260728-093951-5aa34ba6.raw.txt",
  "codex-rtk-safe-20260728-094006-1da97c74.raw.txt",
  "codex-rtk-safe-20260728-102024-f32224cb.raw.txt",
  "codex-rtk-safe-20260728-102139-8731ca7d.raw.txt",
  "codex-rtk-safe-20260728-102147-5e73e97d.raw.txt",
  "codex-rtk-safe-20260728-102152-b5c1cd22.raw.txt",
  "codex-rtk-safe-20260728-102157-039ac1ae.raw.txt",
  "codex-rtk-safe-20260728-102204-46b202f9.raw.txt",
  "codex-rtk-safe-20260728-102209-2e6f4b5e.raw.txt",
  "codex-rtk-safe-20260728-102216-e9031b71.raw.txt",
  "codex-rtk-safe-20260728-102236-afcbaaab.raw.txt",
  "codex-rtk-safe-20260728-102311-f2cc66e7.raw.txt",
  "codex-rtk-safe-20260728-102354-305ebc6d.raw.txt",
  "codex-rtk-safe-20260728-102428-dbd19f12.raw.txt",
  "codex-rtk-safe-20260728-102436-41c0ed70.raw.txt",
  "codex-rtk-safe-20260728-102513-892dad37.raw.txt",
  "codex-rtk-safe-20260728-102531-68d688d1.raw.txt",
  "codex-rtk-safe-20260728-102531-2e4c186d.raw.txt",
  "codex-rtk-safe-20260728-102531-f6fc6aae.raw.txt",
  "codex-rtk-safe-20260728-102531-ee8e8d7e.raw.txt",
  "codex-rtk-safe-20260728-102544-7376ae89.raw.txt",
  "codex-rtk-safe-20260728-102551-4a5ad99e.raw.txt",
  "codex-rtk-safe-20260728-102632-9728f524.raw.txt",
  "codex-rtk-safe-20260728-102740-e8af16cd.raw.txt",
  "codex-rtk-safe-20260728-102745-b3f8941e.raw.txt",
  "codex-rtk-safe-20260728-102822-3b90e223.raw.txt",
  "codex-rtk-safe-20260728-103239-7678e0c7.raw.txt",
  "codex-rtk-safe-20260728-103338-3e7f0f68.raw.txt",
  "codex-rtk-safe-20260728-103352-099379b7.raw.txt",
  "codex-rtk-safe-20260728-103443-6b254abf.raw.txt",
  "codex-rtk-safe-20260728-103443-7e98c789.raw.txt",
  "codex-rtk-safe-20260728-103513-98a47b2b.raw.txt",
  "codex-rtk-safe-20260728-103752-0600d21d.raw.txt",
  "codex-rtk-safe-20260728-103807-4ca92f3e.raw.txt",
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
  kind: "pawmate-day53-evidence-manifest",
  day: 53,
  milestone: "G6A_PASS",
  status: "PASS",
  capturedAt: new Date().toISOString(),
  branch: "feature/day40-rescue-create-20260723",
  commit: "b882788d575afb46a021285b211d1cc4b7f2a3a8",
  containsTestDataOnly: true,
  redactionStatus: "NO_PRODUCTION_SECRETS_LOCAL_TEST_CREDENTIAL_ONLY",
  writerState: "QUIESCENT_NO_ACTIVE_TEST_CLOUD_PROOF_OR_LOCAL_POSTGRES_WRITER",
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
    `DAY53_EVIDENCE_MANIFEST_STALE: ${mismatches.map((item) => item.path).join(", ")}`,
  );
}

JSON.parse(fs.readFileSync(manifestPath, "utf8"));
console.log(
  JSON.stringify({
    verdict: "DAY53_EVIDENCE_MANIFEST_PASS",
    inputs: inputs.length,
    mismatches: 0,
    writerState: manifest.writerState,
    manifest: path.relative(repoRoot, manifestPath).replaceAll("\\", "/"),
    manifestBytes: fs.statSync(manifestPath).size,
    manifestSha256: sha256(manifestPath),
  }),
);
