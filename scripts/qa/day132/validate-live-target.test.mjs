import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { validateLiveTargetManifest } from './validate-live-target.mjs';

const fixture = () => ({
  schemaVersion: 1,
  target: {
    projectRef: 'abcdefghijklmnopqrst',
    supabaseUrl: 'https://abcdefghijklmnopqrst.supabase.co',
    owner: 'Day132 QA owner',
    approvalRef: 'D132 disposable target approval',
    disposable: true,
    noRealUserData: true,
  },
  scope: { day: 'D132', syntheticOnly: true, deleteOnlyRunOwned: true, bucketWideMutation: false },
  fixture: {
    runId: 'd132-12345678',
    provenanceRef: 'Disposable target inventory',
    actorIds: {
      a: '11111111-1111-4111-8111-111111111111',
      b: '22222222-2222-4222-8222-222222222222',
      outsider: '33333333-3333-4333-8333-333333333333',
    },
    threadId: '44444444-4444-4444-8444-444444444444',
    buckets: { staging: 'rescue-media-staging', privateChat: 'adoption-chat-media-private', public: 'rescue-media-public' },
  },
});

test('valid local manifest is not mistaken for cloud proof or authorization', () => {
  assert.deepEqual(validateLiveTargetManifest(fixture()).verdict, 'PREFLIGHT_PASS_LOCAL');
  assert.equal(validateLiveTargetManifest(fixture()).cloudVerified, false);
  assert.equal(validateLiveTargetManifest(fixture()).liveCasesAuthorized, false);
});

test('known production ref is denied even with disposable attestation', () => {
  const candidate = fixture();
  candidate.target.projectRef = 'qeoowayxfqyhfcgnrfnv';
  candidate.target.supabaseUrl = 'https://qeoowayxfqyhfcgnrfnv.supabase.co';
  assert.throws(() => validateLiveTargetManifest(candidate), /PRODUCTION_TARGET_DENIED/);
});

const invalidCases = [
  ['URL mismatch', (m) => { m.target.supabaseUrl = 'https://qeoowayxfqyhfcgnrfnv.supabase.co'; }],
  ['project and host mismatch', (m) => { m.target.supabaseUrl = 'https://12345678901234567890.supabase.co'; }],
  ['HTTP', (m) => { m.target.supabaseUrl = 'http://abcdefghijklmnopqrst.supabase.co'; }],
  ['URL credentials', (m) => { m.target.supabaseUrl = 'https://token@abcdefghijklmnopqrst.supabase.co'; }],
  ['custom port', (m) => { m.target.supabaseUrl = 'https://abcdefghijklmnopqrst.supabase.co:8443'; }],
  ['URL path', (m) => { m.target.supabaseUrl = 'https://abcdefghijklmnopqrst.supabase.co/storage'; }],
  ['missing approval', (m) => { m.target.approvalRef = ''; }],
  ['not disposable', (m) => { m.target.disposable = false; }],
  ['not synthetic', (m) => { m.scope.syntheticOnly = false; }],
  ['bucket-wide mutation', (m) => { m.scope.bucketWideMutation = true; }],
  ['unbounded deletion', (m) => { m.scope.deleteOnlyRunOwned = false; }],
  ['duplicate actors', (m) => { m.fixture.actorIds.outsider = m.fixture.actorIds.a; }],
  ['duplicate buckets', (m) => { m.fixture.buckets.public = m.fixture.buckets.staging; }],
  ['unsafe run ID', (m) => { m.fixture.runId = '../production'; }],
  ['secret-like extra field', (m) => { m.target.serviceRoleKey = 'not-a-real-secret'; }],
  ['unexpected deletion scope', (m) => { m.scope.deleteOutsideRun = true; }],
];

for (const [name, mutate] of invalidCases) {
  test(`preflight rejects ${name} before any cloud call`, () => {
    const candidate = fixture();
    mutate(candidate);
    assert.throws(() => validateLiveTargetManifest(candidate));
  });
}

test('CLI emits local-only verdict and fails closed without echoing manifest contents', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pawmate-day132-preflight-'));
  const path = join(root, 'manifest.json');
  const script = fileURLToPath(new URL('./validate-live-target.mjs', import.meta.url));
  try {
    await writeFile(path, JSON.stringify(fixture()), 'utf8');
    const valid = spawnSync(process.execPath, [script, path], { encoding: 'utf8' });
    assert.equal(valid.status, 0, valid.stderr);
    assert.equal(JSON.parse(valid.stdout).verdict, 'PREFLIGHT_PASS_LOCAL');
    assert.equal(JSON.parse(valid.stdout).liveCasesAuthorized, false);

    const production = fixture();
    production.target.projectRef = 'qeoowayxfqyhfcgnrfnv';
    production.target.supabaseUrl = 'https://qeoowayxfqyhfcgnrfnv.supabase.co';
    production.target.serviceRoleKey = 'sentinel-should-not-appear';
    await writeFile(path, JSON.stringify(production), 'utf8');
    const invalid = spawnSync(process.execPath, [script, path], { encoding: 'utf8' });
    assert.equal(invalid.status, 1);
    assert.equal(invalid.stdout, '');
    assert.doesNotMatch(invalid.stderr, /sentinel-should-not-appear/);
  } finally {
    const owned = resolve(root);
    assert(owned.startsWith(`${resolve(tmpdir())}${sep}pawmate-day132-preflight-`));
    await rm(owned, { recursive: true, force: true });
  }
});
