import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, '../../..');
const verifierPath = path.join(
  scriptDirectory,
  '../ui-v031/protected/verify-protected-paths.ps1',
);
const configPath = path.join(
  scriptDirectory,
  '../ui-v031/protected/protected-paths.json',
);
const baselinePath = path.join(
  repoRoot,
  'output-evidence/ui-v031/UI-CC-2026-07-21-G4B/W0/protected/protected-baseline.json',
);
const priorApprovedDeltaPath = path.join(
  repoRoot,
  'output-evidence/day49/protected/approved-owner-delta-20260723.json',
);
const outputDirectory = path.join(repoRoot, 'output-evidence/day50/protected');
const outputPath = path.join(
  outputDirectory,
  'approved-owner-delta-20260727.json',
);
const verificationPath = path.join(
  outputDirectory,
  'protected-verify-after-approved-owner-delta.json',
);

const allowedAfterHashChanges = new Set([
  'backend/package-lock.json',
  'backend/package.json',
  'docs/architecture/pawmate_api_contract_v1.json',
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
]);

const allowedNewProtectedPaths = new Set([
  'backend/prisma/schema.prisma',
  'backend/prisma/sql/day50_adoption_foundation_patch.sql',
  'backend/prisma/sql/day50_adoption_postflight.sql',
  'backend/prisma/sql/day50_adoption_preflight.sql',
  'backend/prisma/sql/day50_adoption_rollback.sql',
  'backend/prisma/sql/day50_adoption_seed.sql',
  'backend/scripts/day50-adoption-cloud-proof.ts',
  'backend/src/app.ts',
  'backend/src/errors/error-codes.ts',
  'backend/src/features/adoption/persistence/adoption-repository.ts',
  'backend/src/features/adoption/persistence/prisma-adoption-repository.ts',
  'backend/src/routes/adoption.ts',
  'backend/src/services/adoption/adoption-mapper.ts',
  'backend/src/services/adoption/adoption-service.ts',
  'backend/tests/adoption.persistence.contract.test.ts',
  'backend/tests/adoption.repository.test.ts',
  'backend/tests/adoption.routes.test.ts',
  'backend/tests/adoption.service.test.ts',
  'backend/tests/helpers/adoption-fixtures.ts',
  'docs/engineering/phase2_route_data_contract.json',
]);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function runVerifier(extraArgs = []) {
  const result = spawnSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      verifierPath,
      '-Mode',
      'Verify',
      '-RepoRoot',
      repoRoot,
      '-ConfigPath',
      configPath,
      '-BaselineManifest',
      baselinePath,
      ...extraArgs,
    ],
    { cwd: repoRoot, encoding: 'utf8' },
  );
  if (result.error) throw result.error;
  return result;
}

function observeProtectedDelta() {
  const result = runVerifier();
  if (result.status !== 2) {
    throw new Error(
      `Expected fail-closed unapproved delta exit 2, got ${result.status}.`,
    );
  }
  const observed = JSON.parse(result.stdout);
  if (
    observed.status !== 'FAIL' ||
    observed.reason !== 'UNAPPROVED_PROTECTED_PATH_DELTA' ||
    !Array.isArray(observed.changes)
  ) {
    throw new Error('Protected verifier returned an unexpected payload.');
  }
  return observed;
}

function assertExactDay50Delta(observed, priorApprovedDelta) {
  const previousByPath = new Map(
    priorApprovedDelta.changes.map((change) => [change.path, change]),
  );
  const expectedCount =
    priorApprovedDelta.changes.length + allowedNewProtectedPaths.size;
  if (observed.changes.length !== expectedCount) {
    throw new Error(
      `Protected path count drifted: observed ${observed.changes.length}, expected ${expectedCount}.`,
    );
  }
  if (observed.removed !== 0) {
    throw new Error(`Protected path removal is forbidden; observed ${observed.removed}.`);
  }

  const changedAfterHashes = [];
  const observedNewPaths = [];
  for (const change of observed.changes) {
    const previous = previousByPath.get(change.path);
    if (!previous) {
      if (!allowedNewProtectedPaths.has(change.path)) {
        throw new Error(`Unapproved Day 50 protected path: ${change.path}`);
      }
      observedNewPaths.push(change.path);
      continue;
    }

    if (
      previous.changeType !== change.changeType ||
      previous.beforeSha256 !== change.beforeSha256
    ) {
      throw new Error(`Protected baseline semantics drifted for ${change.path}.`);
    }
    if (previous.afterSha256 !== change.afterSha256) {
      changedAfterHashes.push(change.path);
    }
  }

  const unexpectedHashChanges = changedAfterHashes.filter(
    (filePath) => !allowedAfterHashChanges.has(filePath),
  );
  if (unexpectedHashChanges.length > 0) {
    throw new Error(
      `Unexpected prior protected hash changes: ${unexpectedHashChanges.join(', ')}`,
    );
  }
  if (
    changedAfterHashes.length !== allowedAfterHashChanges.size ||
    changedAfterHashes.some(
      (filePath) => !allowedAfterHashChanges.has(filePath),
    )
  ) {
    throw new Error(
      `Expected exact Day 50 prior hash updates, observed: ${changedAfterHashes.join(', ') || 'none'}.`,
    );
  }
  if (
    observedNewPaths.length !== allowedNewProtectedPaths.size ||
    observedNewPaths.some(
      (filePath) => !allowedNewProtectedPaths.has(filePath),
    )
  ) {
    throw new Error(
      `Expected exact Day 50 protected extension, observed: ${observedNewPaths.join(', ') || 'none'}.`,
    );
  }
}

function verifyApprovedDelta(ownerDeltaPath) {
  const result = runVerifier(['-OwnerDeltaManifest', ownerDeltaPath]);
  if (result.status !== 0) {
    throw new Error(
      `Approved protected verification failed with ${result.status}: ${result.stdout.trim()} ${result.stderr.trim()}`,
    );
  }
  const verified = JSON.parse(result.stdout);
  if (
    verified.status !== 'PASS_WITH_APPROVED_OWNER_DELTA' ||
    verified.approvedOwnerDelta !== true
  ) {
    throw new Error('Verifier did not accept the exact Day 50 owner delta.');
  }
  return verified;
}

function main() {
  const observed = observeProtectedDelta();
  const baseline = readJson(baselinePath);
  const config = readJson(configPath);
  const priorApprovedDelta = readJson(priorApprovedDeltaPath);
  assertExactDay50Delta(observed, priorApprovedDelta);

  const approvedAt = new Date();
  const expiresAt = new Date(approvedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
  const manifest = {
    schemaVersion: 1,
    kind: 'pawmate-protected-path-owner-delta',
    policyId: config.policyId,
    baselineId: baseline.baselineId,
    owner: 'Codex lead / Day 50 Adoption backend lane',
    approvedBy:
      'Product Owner (sequential roadmap execution instruction, continued 2026-07-27)',
    reason:
      'Preserve the 53 Day 49 approved deltas and approve only the additive Day 50 Adoption schema, SQL, cloud proof, repository/service/route/tests, locked contract, production dependency patch and execution-ledger update. W0 remains immutable; no protected path is removed or rebaselined.',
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
  fs.writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  const verified = verifyApprovedDelta(outputPath);
  fs.writeFileSync(
    verificationPath,
    `${JSON.stringify(verified, null, 2)}\n`,
    'utf8',
  );

  console.log(
    JSON.stringify({
      status: 'PASS',
      day: 50,
      baselineId: baseline.baselineId,
      changes: manifest.changes.length,
      added: manifest.changes.filter((change) => change.changeType === 'added')
        .length,
      modified: manifest.changes.filter(
        (change) => change.changeType === 'modified',
      ).length,
      approvedNewPaths: allowedNewProtectedPaths.size,
      approvedPriorHashChanges: allowedAfterHashChanges.size,
      rebaseline: false,
      output: path.relative(repoRoot, outputPath).replaceAll('\\', '/'),
      verification: path
        .relative(repoRoot, verificationPath)
        .replaceAll('\\', '/'),
      verificationStatus: verified.status,
    }),
  );
}

main();
