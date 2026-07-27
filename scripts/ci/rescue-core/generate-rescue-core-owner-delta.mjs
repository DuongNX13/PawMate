import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDirectory, '../../..');
const dayArg = process.argv.find((value) => value.startsWith('--day='));
const day = Number(dayArg?.split('=')[1]);
if (![41, 42, 43, 44, 45, 46, 47, 48, 49].includes(day)) {
  throw new Error(
    'Use --day=41, --day=42, --day=43, --day=44, --day=45, --day=46, --day=47, --day=48, or --day=49.',
  );
}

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
const priorApprovedDeltaPath =
  day === 41
    ? path.join(
        repoRoot,
        'output-evidence/day40/protected/approved-owner-delta-20260723.json',
      )
    : path.join(
        repoRoot,
        `output-evidence/day${day - 1}/protected/approved-owner-delta-20260723.json`,
      );
const outputDirectory = path.join(
  repoRoot,
  `output-evidence/day${day}/protected`,
);
const outputPath = path.join(
  outputDirectory,
  'approved-owner-delta-20260723.json',
);
const verificationPath = path.join(
  outputDirectory,
  'protected-verify-after-approved-owner-delta.json',
);
const allowedAfterHashChanges = new Set([
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
  ...(day === 46
    ? [
        'backend/tests/phase2.contract.test.ts',
        'docs/architecture/pawmate_api_contract_v1.json',
      ]
    : []),
]);
const allowedNewProtectedPaths =
  day === 46
    ? new Set([
        'backend/src/services/rescue/rescue-read-mapper.ts',
        'backend/tests/rescue.read.service.test.ts',
      ])
    : day === 48
      ? new Set(['backend/tests/rescue.routes.test.ts'])
    : new Set();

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

function assertPriorApprovalContinuity(observed, priorApprovedDelta) {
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

  const changedAfterHashes = [];
  const observedNewPaths = [];
  for (const change of observed.changes) {
    const previous = previousByPath.get(change.path);
    if (!previous) {
      if (!allowedNewProtectedPaths.has(change.path)) {
        throw new Error(`Unapproved protected path appeared: ${change.path}`);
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

  const unexpected = changedAfterHashes.filter(
    (filePath) => !allowedAfterHashChanges.has(filePath),
  );
  if (unexpected.length > 0) {
    throw new Error(
      `Only the execution ledger may differ from the prior approved owner delta; unexpected: ${unexpected.join(', ')}`,
    );
  }
  if (
    changedAfterHashes.length !== allowedAfterHashChanges.size ||
    changedAfterHashes.some(
      (filePath) => !allowedAfterHashChanges.has(filePath),
    )
  ) {
    throw new Error(
      `Expected the exact Day ${day} approved hash deltas, observed: ${changedAfterHashes.join(', ') || 'none'}.`,
    );
  }
  if (
    observedNewPaths.length !== allowedNewProtectedPaths.size ||
    observedNewPaths.some((filePath) => !allowedNewProtectedPaths.has(filePath))
  ) {
    throw new Error(
      `Expected exact Day ${day} protected-path extension, observed: ${observedNewPaths.join(', ') || 'none'}.`,
    );
  }
}

function verifyApprovedDelta(ownerDeltaPath) {
  const result = runVerifier(['-OwnerDeltaManifest', ownerDeltaPath]);
  if (result.status !== 0) {
    throw new Error(
      `Approved protected-path verification failed with ${result.status}: ${result.stdout.trim()} ${result.stderr.trim()}`,
    );
  }
  const verified = JSON.parse(result.stdout);
  if (
    verified.status !== 'PASS_WITH_APPROVED_OWNER_DELTA' ||
    verified.approvedOwnerDelta !== true
  ) {
    throw new Error('Verifier did not accept the exact owner delta.');
  }
  return verified;
}

function main() {
  const observed = observeProtectedDelta();
  const baseline = readJson(baselinePath);
  const config = readJson(configPath);
  const priorApprovedDelta = readJson(priorApprovedDeltaPath);
  assertPriorApprovalContinuity(observed, priorApprovedDelta);

  const approvedAt = new Date();
  const expiresAt = new Date(approvedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
  const manifest = {
    schemaVersion: 1,
    kind: 'pawmate-protected-path-owner-delta',
    policyId: config.policyId,
    baselineId: baseline.baselineId,
    owner: `Codex lead / Day ${day} Rescue core lane`,
    approvedBy:
      day >= 44
        ? `Product Owner (explicit Day ${day} execution instruction; active goal reaffirmed 2026-07-27)`
        : 'Product Owner (explicit Day 40-43 blocker-closure instruction, 2026-07-23)',
    reason:
      day === 46
        ? 'Preserve all 50 prior approved protected changes, approve the exact additive detail-version mapper, mapper test, API contract and contract-test changes required by the Day 46 optimistic-concurrency contract, plus the Day 46 execution-ledger update. W0 remains immutable and is not rebaselined.'
        : day === 48
          ? 'Preserve all 52 prior approved protected changes, approve only the existing Rescue route exact-response expectation for the Day 46 detail-version contract, plus the Day 48 execution-ledger update. No runtime response or W0 baseline is changed.'
        : `Preserve the exact prior approved protected path set while approving only the Day ${day} execution-ledger update. W0 remains immutable; no protected path is added, removed, or rebaselined.`,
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
      day,
      baselineId: baseline.baselineId,
      preservedPriorPathSet: true,
      changes: manifest.changes.length,
      added: manifest.changes.filter(
        (change) => change.changeType === 'added',
      ).length,
      modified: manifest.changes.filter(
        (change) => change.changeType === 'modified',
      ).length,
      approvedNewPaths: allowedNewProtectedPaths.size,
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
