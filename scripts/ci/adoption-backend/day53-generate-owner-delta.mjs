import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, "../../..");
const verifierPath = path.join(
  scriptDirectory,
  "../ui-v031/protected/verify-protected-paths.ps1",
);
const configPath = path.join(
  scriptDirectory,
  "../ui-v031/protected/protected-paths.json",
);
const baselinePath = path.join(
  repoRoot,
  "output-evidence/ui-v031/UI-CC-2026-07-21-G4B/W0/protected/protected-baseline.json",
);
const priorApprovedDeltaPath = path.join(
  repoRoot,
  "output-evidence/day52/protected/approved-owner-delta-20260728.json",
);
const outputDirectory = path.join(repoRoot, "output-evidence/day53/protected");
const observedPath = path.join(
  outputDirectory,
  "protected-observed-before-owner-delta.json",
);
const outputPath = path.join(
  outputDirectory,
  "approved-owner-delta-20260728.json",
);
const verificationPath = path.join(
  outputDirectory,
  "protected-verify-after-approved-owner-delta.json",
);

const allowedAfterHashChanges = new Set([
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
  "docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md",
]);
const allowedNewDeltaPaths = new Set([
  "backend/tests/rescue.write.service.test.ts",
]);

const readJson = (filePath) =>
  JSON.parse(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));

const runVerifier = (extraArgs = []) =>
  spawnSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      verifierPath,
      "-Mode",
      "Verify",
      "-RepoRoot",
      repoRoot,
      "-ConfigPath",
      configPath,
      "-BaselineManifest",
      baselinePath,
      ...extraArgs,
    ],
    { cwd: repoRoot, encoding: "utf8" },
  );

const observeProtectedDelta = () => {
  const result = runVerifier();
  if (result.error) throw result.error;
  if (result.status !== 2) {
    throw new Error(
      `Expected fail-closed unapproved delta exit 2, got ${result.status}.`,
    );
  }
  const observed = JSON.parse(result.stdout);
  if (
    observed.status !== "FAIL" ||
    observed.reason !== "UNAPPROVED_PROTECTED_PATH_DELTA" ||
    !Array.isArray(observed.changes)
  ) {
    throw new Error("Protected verifier returned an unexpected payload.");
  }
  return observed;
};

const assertExactDay53Delta = (observed, priorApprovedDelta) => {
  const previousByPath = new Map(
    priorApprovedDelta.changes.map((change) => [change.path, change]),
  );
  if (
    observed.changes.length !==
    priorApprovedDelta.changes.length + allowedNewDeltaPaths.size
  ) {
    throw new Error(
      `Protected path count drifted: observed ${observed.changes.length}, expected ${priorApprovedDelta.changes.length + allowedNewDeltaPaths.size}.`,
    );
  }
  if (observed.removed !== 0) {
    throw new Error(
      `Protected path removal is forbidden; observed ${observed.removed}.`,
    );
  }

  const changedAfterHashes = [];
  const observedNewDeltaPaths = [];
  observed.changes.forEach((change) => {
    const previous = previousByPath.get(change.path);
    if (!previous) {
      if (
        !allowedNewDeltaPaths.has(change.path) ||
        change.changeType !== "modified"
      ) {
        throw new Error(`Unapproved Day 53 protected path: ${change.path}`);
      }
      observedNewDeltaPaths.push(change.path);
      return;
    }
    if (
      previous.changeType !== change.changeType ||
      previous.beforeSha256 !== change.beforeSha256
    ) {
      throw new Error(
        `Protected baseline semantics drifted for ${change.path}.`,
      );
    }
    if (previous.afterSha256 !== change.afterSha256) {
      changedAfterHashes.push(change.path);
    }
  });

  if (
    changedAfterHashes.length !== allowedAfterHashChanges.size ||
    changedAfterHashes.some((item) => !allowedAfterHashChanges.has(item))
  ) {
    throw new Error(
      `Expected exact Day 53 prior hash updates, observed: ${changedAfterHashes.join(", ") || "none"}.`,
    );
  }
  if (
    observedNewDeltaPaths.length !== allowedNewDeltaPaths.size ||
    observedNewDeltaPaths.some((item) => !allowedNewDeltaPaths.has(item))
  ) {
    throw new Error(
      `Expected exact Day 53 new delta paths, observed: ${observedNewDeltaPaths.join(", ") || "none"}.`,
    );
  }
};

const verifyApprovedDelta = (ownerDeltaPath) => {
  const result = runVerifier(["-OwnerDeltaManifest", ownerDeltaPath]);
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `Approved protected verification failed with ${result.status}: ${result.stdout.trim()} ${result.stderr.trim()}`,
    );
  }
  const verified = JSON.parse(result.stdout);
  if (
    verified.status !== "PASS_WITH_APPROVED_OWNER_DELTA" ||
    verified.approvedOwnerDelta !== true
  ) {
    throw new Error("Verifier did not accept the exact Day 53 owner delta.");
  }
  return verified;
};

const main = () => {
  const observed = observeProtectedDelta();
  const baseline = readJson(baselinePath);
  const config = readJson(configPath);
  const priorApprovedDelta = readJson(priorApprovedDeltaPath);
  assertExactDay53Delta(observed, priorApprovedDelta);

  const approvedAt = new Date();
  const expiresAt = new Date(approvedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
  const manifest = {
    schemaVersion: 1,
    kind: "pawmate-protected-path-owner-delta",
    policyId: config.policyId,
    baselineId: baseline.baselineId,
    owner: "Codex lead / Day 53 Adoption backend G6A lane",
    approvedBy:
      "Product Owner (explicit G6A exception-resolution instruction, 2026-07-28)",
    reason:
      "Preserve all 92 Day 52 approved protected deltas; approve 12 prior after-hash updates plus one newly modified protected test path for Prettier-only normalization of the exact 12-file baseline allowlist and the Day 53 ledger update. No behavior, schema, migration, package, API contract, route/data contract, historical evidence, or W0 baseline changes.",
    approvedAtUtc: approvedAt.toISOString(),
    expiresAtUtc: expiresAt.toISOString(),
    changes: observed.changes.map((change) => ({
      path: change.path,
      changeType: change.changeType,
      beforeSha256: change.beforeSha256 ?? null,
      afterSha256: change.afterSha256 ?? null,
    })),
  };

  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(
    observedPath,
    `${JSON.stringify(observed, null, 2)}\n`,
    "utf8",
  );
  fs.writeFileSync(
    outputPath,
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
  const verified = verifyApprovedDelta(outputPath);
  fs.writeFileSync(
    verificationPath,
    `${JSON.stringify(verified, null, 2)}\n`,
    "utf8",
  );

  console.log(
    JSON.stringify({
      status: "PASS",
      day: 53,
      baselineId: baseline.baselineId,
      changes: manifest.changes.length,
      added: manifest.changes.filter((change) => change.changeType === "added")
        .length,
      modified: manifest.changes.filter(
        (change) => change.changeType === "modified",
      ).length,
      approvedNewPaths: allowedNewDeltaPaths.size,
      approvedPriorHashChanges: allowedAfterHashChanges.size,
      rebaseline: false,
      output: path.relative(repoRoot, outputPath).replaceAll("\\", "/"),
      verification: path
        .relative(repoRoot, verificationPath)
        .replaceAll("\\", "/"),
      verificationStatus: verified.status,
    }),
  );
};

main();
