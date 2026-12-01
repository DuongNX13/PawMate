import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { buildMediaBytesPlan } from './day137-mediabytes-plan-r18.mjs';
import { makeProviderPng } from '../../../backend/scripts/day137-provider-fixture.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const out = path.join(root, 'output-evidence/security/day137/d137-private-media-20261005-r20');
assert(!fs.existsSync(out), 'IMMUTABLE_RUN');
fs.mkdirSync(out, { recursive: true });
const write = (n, v) => fs.writeFileSync(path.join(out, n),
  JSON.stringify(v, null, 2) + '\n', { flag: 'wx' });
const reference = p => {
  const b = fs.readFileSync(path.join(root, p));
  return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') };
};
const f = { users: { owner_adopter: 'owner', outsider: 'outsider', shelter_A: 'shelterA',
  shelter_B: 'shelterB' }, thread: 'thread', media: 'media', missingId: 'missing' };
const recipes = buildMediaBytesPlan(f, makeProviderPng()).filter(p => p.kind === 'private')
  .map(p => ({ ...p, id: p.id.replace('D137-R18-', 'D137-R20-'),
    fixture: { independentSql: 'mediaRowsQuery', owner: 'owner_adopter',
      members: ['owner_adopter', 'shelter_A'], object: 'one random owned private PNG',
      session: p.state === 'revoked' ? 'logout + Redis user-index/readback' : 'active',
      mediaStatus: p.state === 'staging' ? 'verified' : 'attached',
      publicUrl: p.state === 'legacy-public' ? 'declared synthetic URL' : null },
    requiredOracles: ['exact response identity/status', 'typed safe error or real byte SHA/count',
      'Cache-Control/Pragma/Vary/nosniff', 'exact media/member projection',
      'all 28 SQL table hashes unchanged', 'native rows unchanged', 'no local-file effects'],
  }));
assert.equal(recipes.length, 25);
assert.equal(recipes.filter(p => p.baseline).length, 5);
const queue = JSON.parse(fs.readFileSync(path.join(root,
  'output-evidence/security/day137/d137-provider-reconciliation-20261005-r19/remaining-work.json')));
const baseline = queue.rows.filter(r => r.path === '/adoption/chat/:threadId/media/:mediaId');
assert.equal(baseline.length, 5);
for (const row of baseline) {
  const matches = recipes.filter(p => p.baseline && p.role === row.role);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].expectedStatus, row.declaredExpectedStatus);
}
const protectedSource = JSON.parse(fs.readFileSync(path.join(root,
  'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json')));
for (const ref of protectedSource.files) assert.deepEqual(reference(ref.path), ref);
const refs = ['backend/scripts/day137-private-media-proof-r20.ts',
  'backend/scripts/day137-bootstrap-r20.ts', 'backend/scripts/day137-private-media-budget-r20.mjs',
  'backend/scripts/day137-effective-config-preflight-r20.ts',
  'scripts/qa/day137/Invoke-Day137PrivateMediaMatrix-r20.ps1',
  'scripts/qa/day137/day137-mediabytes-oracle-r18.mjs',
  'scripts/qa/day137/day137-mediabytes-plan-r18.mjs'].map(reference);
const producer = fs.readFileSync(path.join(root, refs[0].path), 'utf8');
assert(!producer.includes('photoApp=buildApp'), 'PHOTO_BOOTSTRAP_STILL_COUPLED');
assert(!producer.includes('supabaseUrl:undefined'), 'PROVIDER_DELETION');
assert(producer.includes('buildDay137ProductionConfig(provider,db,redisUrl)'));
const tests = spawnSync(process.execPath, ['--test',
  'scripts/qa/day137/day137-mediabytes-preflight-r18.test.mjs'],
  { cwd: root, encoding: 'utf8', timeout: 60000 });
fs.writeFileSync(path.join(out, 'oracle-tests.stdout.log'), tests.stdout ?? '', { flag: 'wx' });
fs.writeFileSync(path.join(out, 'oracle-tests.stderr.log'), tests.stderr ?? '', { flag: 'wx' });
assert.equal(tests.status, 0, 'EXISTING_BYTE_ORACLE_PREFLIGHT');
write('contract.json', { schemaVersion: 1, scope: 'PRIVATE_CHAT_DOWNLOAD_ONLY',
  sourceFingerprint: protectedSource.sourceFingerprint, baseline, recipes, refs,
  rollback: 'new harness files only; frozen R18/R19 and protected source unchanged',
  fullStateContractComplete: false, fullDay137Acceptance: false,
  otherSurfaceRequirements: queue.rows.filter(r => !baseline.includes(r)).map(r => r.id),
  firstFailureRetention: true });
write('envelope.json', { day: 137, runtimeCallsMax: 120, runtimeMinutesMax: 30,
  cleanupReserveMinutes: 5, cloudCallsMax: 10, modelEvaluationCallsMax: 0,
  correctionsPerFailureClassMax: 1,
  authority: 'user requested execution of diagnosed repair; previously approved project metadata/owned synthetic-image scope',
  scope: '25 private download recipes, 5 baseline; one owned private object; fixed production config',
  prohibited: ['bucket/policy/account changes', 'existing object mutation', 'production guard changes'],
  oldEnvelopesReset: false, fullDay137Acceptance: false });
write('preflight.json', { verdict: 'PASS_SCOPED_CONTRACT_AND_ORACLE', recipes: 25,
  baseline: 5, expectedRuntimeCalls: 33, maxCloudCalls: 10, oracleTestsExit: tests.status,
  bootstrapRegression: reference('output-evidence/security/day137/d137-bootstrap-20261005-r20/validation.json'),
  providerConfigValidatedByRunnerBeforeStartup: true });
console.log(JSON.stringify({ recipes: 25, baseline: 5, maxCloudCalls: 10, oracleTestsExit: tests.status }));
