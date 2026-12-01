import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import test from 'node:test';

import { assertExactCopy, runMigrationFixture } from './run-chat-media-migration-dry-run.mjs';

async function withFixture(run) {
  const prefix = join(tmpdir(), `pawmate-day132-${randomUUID()}-`);
  const ownerRoot = await mkdtemp(prefix);
  try {
    return await run(join(ownerRoot, 'run'));
  } finally {
    const absolute = resolve(ownerRoot);
    if (!absolute.startsWith(`${resolve(tmpdir())}${sep}pawmate-day132-`)) {
      throw new Error('Refusing to clean up an unowned fixture directory.');
    }
    await rm(absolute, { recursive: true, force: true });
  }
}

const exists = async (target) => {
  try {
    await access(target);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
};

test('synthetic cutover removes chat public paths and restores only private bytes', async () => {
  await withFixture(async (root) => {
    const { result } = await runMigrationFixture(root);
    assert.equal(result.verdict, 'PASS');
    assert(Object.values(result.checks).every(Boolean));
    assert.equal(result.objectMapping.length, 2);
    assert.equal(result.rollback.oldPublicGet, 404);
    assert.equal(result.rollback.referencePublicUrl, null);
    assert.equal(await exists(join(root, 'fixture-store/public-bucket/adoption_chat/legacy-chat-media-001.jpg')), false);
    assert.equal(await exists(join(root, 'fixture-store/public-bucket/pet/profile-photo-001.jpg')), true);
    assert.equal(await exists(join(root, 'fixture-store/public-bucket/rescue/case-photo-001.jpg')), true);
    const reference = JSON.parse(await readFile(join(root, 'media-reference.json'), 'utf8'));
    assert.equal(reference.publicUrl, null);
    assert.match(reference.storageKey, /^adoption_chat\/52000000-0000-4000-8000-000000000002\/52000000-0000-4000-8000-000000000003\/[a-f0-9]{64}\/private\.jpg$/);
    await assert.rejects(() => runMigrationFixture(root), /overwrite/);
  });
});

test('copy corruption aborts before removing public bytes or updating the reference', async () => {
  await withFixture(async (root) => {
    await assert.rejects(
      () => runMigrationFixture(root, { corruptPrivateCopy: true }),
      /Copied bytes or SHA-256 differ/,
    );
    assert.equal(await exists(join(root, 'fixture-store/public-bucket/adoption_chat/legacy-chat-media-001.jpg')), true);
    assert.equal(await exists(join(root, 'media-reference.json')), false);
    assert.equal(await exists(join(root, 'migration-dry-run.json')), false);
  });
});

test('reference update failure keeps old public path disabled and cannot claim PASS', async () => {
  await withFixture(async (root) => {
    await assert.rejects(
      () => runMigrationFixture(root, { failReferenceUpdate: true }),
      /Controlled reference-update failure/,
    );
    assert.equal(await exists(join(root, 'fixture-store/public-bucket/adoption_chat/legacy-chat-media-001.jpg')), false);
    assert.equal(await exists(join(root, `fixture-store/private-chat-bucket/adoption_chat/52000000-0000-4000-8000-000000000002/52000000-0000-4000-8000-000000000003/${'a'.repeat(64)}/private.jpg`)), true);
    assert.equal(await exists(join(root, 'media-reference.json')), false);
    assert.equal(await exists(join(root, 'migration-dry-run.json')), false);
  });
});

test('byte/hash oracle rejects a controlled mutation', () => {
  assert.throws(
    () => assertExactCopy(Buffer.from('private original'), Buffer.from('public mutation')),
    /Copied bytes or SHA-256 differ/,
  );
});
