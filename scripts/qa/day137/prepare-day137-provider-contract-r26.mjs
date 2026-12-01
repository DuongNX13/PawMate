import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { CONTRACT_ID, ORIGIN, artifact, verifyReference } from './day137-provider-budget-r26.mjs';
import { REQUIRED } from './day137-final-provider-oracle-r24c.mjs';

export const HARNESS_PATHS = [
  'backend/scripts/day137-final-provider-proof-r26.ts',
  'backend/scripts/day137-provider-cleanup-r26.mjs',
  'backend/node_modules/tsx/package.json',
  'backend/node_modules/tsx/dist/loader.mjs',
  'scripts/qa/day137/Invoke-Day137FinalProvider-r26.ps1',
  'scripts/qa/day137/close-day137-final-provider-r26.mjs',
  'scripts/qa/day137/day137-provider-budget-r26.mjs',
  'scripts/qa/day137/day137-final-provider-oracle-r24c.mjs',
  'scripts/qa/day137/day137-sql-timestamp-r24c.mjs',
  'backend/scripts/day137-final-provider-boundary-r24.mjs',
  'backend/scripts/day137-provider-guard.mjs',
  'backend/scripts/day137-provider-fixture.mjs',
  'backend/scripts/day137-bootstrap-r20.ts',
  'backend/scripts/day137-effective-config-preflight-r20.ts',
  'scripts/qa/day137/day137-public-sql-r8b.mjs',
  'scripts/qa/day137/close-day137-provider-partial-r24c.mjs',
  'backend/package-lock.json', 'backend/prisma/schema.prisma',
  'backend/node_modules/@supabase/storage-js/dist/index.cjs',
  'docs/management/gates/D136-SECURITY-EXIT-20261001.json',
  'docs/management/gates/D137-SECURITY-PROGRESS-20261006-R25.json',
  'output-evidence/security/day137/d137-review-photo-controls-20261005-r23/remaining-queue.json',
];

export function prepare(root, runId, controls) {
  assert(/^d137-final-provider-[a-z0-9-]{6,32}-r26$/.test(runId));
  assert(controls.startsWith('output-evidence/security/day137/') && !controls.split('/').includes('..'));
  const out = path.join(root, controls), sourcePath = 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json';
  fs.mkdirSync(out, { recursive: true });
  const source = JSON.parse(fs.readFileSync(path.join(root, sourcePath), 'utf8'));
  source.files.forEach(ref => verifyReference(root, ref));
  const previous = JSON.parse(fs.readFileSync(path.join(root, HARNESS_PATHS.at(-1)), 'utf8'));
  const cases = previous.rows.filter(row => REQUIRED.includes(row.id));
  assert.equal(cases.length, 15);
  const c = {
    schemaVersion: 1, day: 137, contractId: CONTRACT_ID, runId,
    sourceFingerprint: source.sourceFingerprint, sourceManifest: artifact(root, sourcePath),
    scope: 'Fifteen fresh native Auth/media baselines only; not full Day137 acceptance',
    requiredCaseIds: REQUIRED, cases, refs: HARNESS_PATHS.map(p => artifact(root, p)),
    allowlistedProject: 'qeoowayxfqyhfcgnrfnv', origin: ORIGIN,
    authorityStatus: 'PENDING_FRESH_EXACT_SCOPE', authorityApproval: null,
    cloudCallsMax: 45, cloudOrdinaryMax: 32, cloudCleanupReserve: 13,
    runtimeCallsMax: 80, runtimeMinutesMax: 60, modelEvaluationCallsMax: 0,
    maximumOwnedAuthAccounts: 5, maximumOwnedStorageObjects: 2,
    permittedRemoteWrites: ['five unique owned synthetic Auth fixtures without sending email', 'two exact unique owned synthetic objects', 'delete/readback only exact owned fixtures'],
    prohibited: ['closed campaign reuse', 'policy/bucket/config or existing data change', 'production source/router/flags/lockfile changes', 'deadline waiver or reset', 'new Day', 'credential output'],
    requiredOutputs: ['state-results.json', 'provider-journal.json', 'provider-cleanup.json', 'fixture-cleanup.json', 'cleanup.json', 'acceptance-validation.json', 'cleanup-provenance-validation.json', 'evidence-manifest.json', 'freeze-validation.json'],
    previousAcceptedCanonical: 305, maximumAfterThisLane: 320,
    fullDay137Acceptance: false, executed: false, cloudCallsDispatched: 0,
  };
  fs.writeFileSync(path.join(out, 'contract.json'), JSON.stringify(c, null, 2) + '\n', { flag: 'wx' });
  return c;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const root = path.resolve(import.meta.dirname, '../../..');
  const c = prepare(root, process.argv[2], process.argv[3]);
  console.log(JSON.stringify({ contract: c.contractId, runId: c.runId, cases: c.cases.length,
    authority: c.authorityStatus, cloudCallsDispatched: 0, fullDay137Acceptance: false }));
}
