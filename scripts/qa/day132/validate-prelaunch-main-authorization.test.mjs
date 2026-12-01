import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { validatePrelaunchMainAuthorization } from './validate-prelaunch-main-authorization.mjs';

const fixture = () => ({
  schemaVersion: 1,
  target: {
    projectRef: 'qeoowayxfqyhfcgnrfnv',
    supabaseUrl: 'https://qeoowayxfqyhfcgnrfnv.supabase.co/',
    classification: 'prelaunch_main_no_real_user_data',
    owner: 'PawMate project owner',
  },
  authorization: {
    approvalRef: 'User approved run-owned synthetic D132 fixtures',
    bucketCreationApprovalRef: 'User approved exact private bucket creation',
    existingAuthUsersUntouched: true,
    existingObjectsUntouched: true,
  },
  scope: {
    day: 'D132',
    syntheticOnly: true,
    deleteOnlyRunOwned: true,
    policyMutation: false,
    existingBucketMutation: false,
    existingObjectMutation: false,
    createPrivateBucketOnly: 'adoption-chat-media-private',
  },
  privateBucket: {
    name: 'adoption-chat-media-private',
    public: false,
    fileSizeLimit: 52428800,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'],
  },
});

test('accepts only the exact bounded prelaunch-main authorization', () => {
  const result = validatePrelaunchMainAuthorization(fixture());
  assert.equal(result.verdict, 'PRELAUNCH_MAIN_AUTHORIZATION_PASS_LOCAL');
  assert.equal(result.cloudVerified, false);
  assert.equal(result.liveCasesAuthorized, false);
});

const invalidCases = [
  ['wrong project', (value) => { value.target.projectRef = 'abcdefghijklmnopqrst'; }],
  ['wrong URL', (value) => { value.target.supabaseUrl = 'https://abcdefghijklmnopqrst.supabase.co/'; }],
  ['unclassified users', (value) => { value.target.classification = 'unknown'; }],
  ['missing fixture approval', (value) => { value.authorization.approvalRef = ''; }],
  ['missing bucket creation approval', (value) => { value.authorization.bucketCreationApprovalRef = ''; }],
  ['touch existing users', (value) => { value.authorization.existingAuthUsersUntouched = false; }],
  ['touch existing objects', (value) => { value.authorization.existingObjectsUntouched = false; }],
  ['policy mutation', (value) => { value.scope.policyMutation = true; }],
  ['existing bucket mutation', (value) => { value.scope.existingBucketMutation = true; }],
  ['existing object mutation', (value) => { value.scope.existingObjectMutation = true; }],
  ['different bucket', (value) => { value.privateBucket.name = 'posts'; }],
  ['public bucket', (value) => { value.privateBucket.public = true; }],
  ['unbounded file size', (value) => { value.privateBucket.fileSizeLimit = 0; }],
  ['extra MIME type', (value) => { value.privateBucket.allowedMimeTypes.push('text/html'); }],
  ['unexpected secret field', (value) => { value.target.serviceRoleKey = 'sentinel'; }],
];

for (const [name, mutate] of invalidCases) {
  test(`rejects ${name}`, () => {
    const value = fixture();
    mutate(value);
    assert.throws(() => validatePrelaunchMainAuthorization(value));
  });
}

test('CLI is secret-safe and emits a local-only verdict', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'pawmate-d132-main-auth-'));
  const manifestPath = join(directory, 'authorization.json');
  const script = fileURLToPath(
    new URL('./validate-prelaunch-main-authorization.mjs', import.meta.url),
  );
  try {
    await writeFile(manifestPath, JSON.stringify(fixture()), 'utf8');
    const valid = spawnSync(process.execPath, [script, manifestPath], {
      encoding: 'utf8',
    });
    assert.equal(valid.status, 0, valid.stderr);
    const output = JSON.parse(valid.stdout);
    assert.equal(output.liveCasesAuthorized, false);

    const invalid = fixture();
    invalid.target.serviceRoleKey = 'sentinel-must-not-be-echoed';
    await writeFile(manifestPath, JSON.stringify(invalid), 'utf8');
    const rejected = spawnSync(process.execPath, [script, manifestPath], {
      encoding: 'utf8',
    });
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stdout, '');
    assert.doesNotMatch(rejected.stderr, /sentinel-must-not-be-echoed/);
  } finally {
    const owned = resolve(directory);
    assert(owned.startsWith(`${resolve(tmpdir())}${sep}pawmate-d132-main-auth-`));
    await rm(owned, { recursive: true, force: true });
  }
});
