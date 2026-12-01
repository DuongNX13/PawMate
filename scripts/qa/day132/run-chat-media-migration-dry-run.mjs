import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, copyFile, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '../../..');
const THREAD_ID = '52000000-0000-4000-8000-000000000002';
const MEDIA_ID = '52000000-0000-4000-8000-000000000003';
const PRIVATE_HASH = 'a'.repeat(64);

const OBJECTS = Object.freeze({
  chat: 'adoption_chat/legacy-chat-media-001.jpg',
  orphan: 'adoption_chat/orphan-chat-media-002.jpg',
  pet: 'pet/profile-photo-001.jpg',
  rescue: 'rescue/case-photo-001.jpg',
  private: `adoption_chat/${THREAD_ID}/${MEDIA_ID}/${PRIVATE_HASH}/private.jpg`,
  quarantineChat: 'quarantine/adoption_chat/media-001/legacy.jpg',
  quarantineOrphan: 'quarantine/adoption_chat/orphan-chat-media-002.jpg',
});

const FIXTURE_BYTES = Object.freeze({
  chat: Buffer.from('PawMate Day132 synthetic legacy private chat attachment\n', 'utf8'),
  orphan: Buffer.from('PawMate Day132 synthetic orphan chat attachment\n', 'utf8'),
  pet: Buffer.from('PawMate Day132 synthetic public pet image fixture\n', 'utf8'),
  rescue: Buffer.from('PawMate Day132 synthetic public Rescue image fixture\n', 'utf8'),
});

const digest = (bytes) => ({
  bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
});

const pathFor = (bucketRoot, key) => {
  if (!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(?:jpg|png)$/.test(key)) {
    throw new Error(`Unsafe fixture object key: ${key}`);
  }
  const absoluteRoot = resolve(bucketRoot);
  const target = resolve(absoluteRoot, key);
  if (!target.startsWith(`${absoluteRoot}${sep}`)) {
    throw new Error('Fixture object escaped its bucket root.');
  }
  return target;
};

const put = async (bucket, key, bytes) => {
  const target = pathFor(bucket, key);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, bytes);
};

const get = async (bucket, key) => readFile(pathFor(bucket, key));

const exists = async (bucket, key) => {
  try {
    await access(pathFor(bucket, key));
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
};

const publicGet = async (bucket, key) => {
  if (!(await exists(bucket, key))) return { status: 404, bytes: null };
  return { status: 200, bytes: await get(bucket, key) };
};

export function assertExactCopy(expected, actual) {
  assert.deepEqual(digest(actual), digest(expected), 'Copied bytes or SHA-256 differ');
}

const copyVerified = async (sourceBucket, sourceKey, destinationBucket, destinationKey) => {
  const sourceBytes = await get(sourceBucket, sourceKey);
  const target = pathFor(destinationBucket, destinationKey);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(pathFor(sourceBucket, sourceKey), target);
  assertExactCopy(sourceBytes, await readFile(target));
  return digest(sourceBytes);
};

const writeJson = async (target, value) =>
  writeFile(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');

export async function runMigrationFixture(root, options = {}) {
  if (!isAbsolute(root)) throw new Error('Evidence root must be absolute.');
  const evidenceRoot = resolve(root);
  if (await existsDirectory(evidenceRoot)) {
    throw new Error('Refusing to overwrite an existing migration evidence directory.');
  }
  await mkdir(evidenceRoot, { recursive: true });
  const publicBucket = join(evidenceRoot, 'fixture-store', 'public-bucket');
  const privateBucket = join(evidenceRoot, 'fixture-store', 'private-chat-bucket');
  await put(publicBucket, OBJECTS.chat, FIXTURE_BYTES.chat);
  await put(publicBucket, OBJECTS.orphan, FIXTURE_BYTES.orphan);
  await put(publicBucket, OBJECTS.pet, FIXTURE_BYTES.pet);
  await put(publicBucket, OBJECTS.rescue, FIXTURE_BYTES.rescue);

  const media = {
    mediaId: MEDIA_ID,
    threadId: THREAD_ID,
    purpose: 'adoption_chat',
    storageKey: OBJECTS.chat,
    publicUrl: `fixture://public-bucket/${OBJECTS.chat}`,
  };
  const ticket = {
    ticketId: 'fixture-pending-ticket-001',
    targetKey: OBJECTS.chat,
    status: 'EXPIRED_BEFORE_CUTOVER',
  };
  const before = {
    media: { ...media },
    legacyPublicGet: (await publicGet(publicBucket, OBJECTS.chat)).status,
    orphanPublicGet: (await publicGet(publicBucket, OBJECTS.orphan)).status,
    pendingTicket: ticket,
    publicPet: digest(await get(publicBucket, OBJECTS.pet)),
    publicRescue: digest(await get(publicBucket, OBJECTS.rescue)),
  };
  assert.equal(before.legacyPublicGet, 200, 'RED fixture must expose legacy chat bytes');
  assert.equal(before.orphanPublicGet, 200, 'RED fixture must expose orphan chat bytes');
  await writeJson(join(evidenceRoot, 'before.json'), before);

  // Both copies are verified before the public object or its reference changes.
  const mapped = await copyVerified(
    publicBucket, OBJECTS.chat, privateBucket, OBJECTS.private,
  );
  if (options.corruptPrivateCopy) {
    await put(privateBucket, OBJECTS.private, Buffer.from('controlled corruption'));
  }
  assertExactCopy(FIXTURE_BYTES.chat, await get(privateBucket, OBJECTS.private));
  await copyVerified(
    publicBucket, OBJECTS.chat, privateBucket, OBJECTS.quarantineChat,
  );
  const orphan = await copyVerified(
    publicBucket, OBJECTS.orphan, privateBucket, OBJECTS.quarantineOrphan,
  );

  // Cut off the old public path before switching the fixture database reference.
  await unlink(pathFor(publicBucket, OBJECTS.chat));
  await unlink(pathFor(publicBucket, OBJECTS.orphan));
  assert.equal((await publicGet(publicBucket, OBJECTS.chat)).status, 404);
  assert.equal((await publicGet(publicBucket, OBJECTS.orphan)).status, 404);
  if (options.failReferenceUpdate) {
    throw new Error('Controlled reference-update failure: keep legacy public path disabled');
  }
  media.storageKey = OBJECTS.private;
  media.publicUrl = null;
  await writeJson(join(evidenceRoot, 'media-reference.json'), media);

  assert.equal(media.publicUrl, null);
  assert.equal(media.storageKey, OBJECTS.private);
  assertExactCopy(FIXTURE_BYTES.chat, await get(privateBucket, media.storageKey));
  assert.deepEqual(digest(await get(publicBucket, OBJECTS.pet)), before.publicPet);
  assert.deepEqual(digest(await get(publicBucket, OBJECTS.rescue)), before.publicRescue);

  const cutover = {
    media: { ...media },
    oldPublicGet: (await publicGet(publicBucket, OBJECTS.chat)).status,
    orphanPublicGet: (await publicGet(publicBucket, OBJECTS.orphan)).status,
    privateObject: mapped,
    quarantinedLegacy: digest(await get(privateBucket, OBJECTS.quarantineChat)),
    quarantinedOrphan: orphan,
    publicPetGet: (await publicGet(publicBucket, OBJECTS.pet)).status,
    publicRescueGet: (await publicGet(publicBucket, OBJECTS.rescue)).status,
  };
  await writeJson(join(evidenceRoot, 'cutover.json'), cutover);

  // A rollback restores only the canonical private key from private quarantine.
  await put(privateBucket, OBJECTS.private, Buffer.from('synthetic damaged private copy'));
  assert.notDeepEqual(digest(await get(privateBucket, OBJECTS.private)), mapped);
  await copyVerified(
    privateBucket, OBJECTS.quarantineChat, privateBucket, OBJECTS.private,
  );
  assertExactCopy(FIXTURE_BYTES.chat, await get(privateBucket, media.storageKey));
  assert.equal((await publicGet(publicBucket, OBJECTS.chat)).status, 404);
  assert.equal(media.publicUrl, null);

  const result = {
    runId: evidenceRoot.split(sep).at(-1),
    fixtureOnly: true,
    verdict: 'PASS',
    source: 'synthetic local filesystem objects and reference; no cloud or user data',
    checks: {
      redLegacyPublicGet: before.legacyPublicGet === 200,
      privateCopyExact: true,
      oldPublicGetDenied: cutover.oldPublicGet === 404,
      orphanPublicGetDenied: cutover.orphanPublicGet === 404,
      referencePrivateOnly: media.publicUrl === null && media.storageKey === OBJECTS.private,
      rollbackPrivateOnly: true,
      publicPetUnchanged: cutover.publicPetGet === 200,
      publicRescueUnchanged: cutover.publicRescueGet === 200,
      pendingTicketExpiredBeforeCutover: ticket.status === 'EXPIRED_BEFORE_CUTOVER',
    },
    objectMapping: [
      { role: 'referenced_chat', mediaId: MEDIA_ID, threadId: THREAD_ID, from: OBJECTS.chat, to: OBJECTS.private, quarantine: OBJECTS.quarantineChat, ...mapped },
      { role: 'orphan_chat', from: OBJECTS.orphan, to: null, quarantine: OBJECTS.quarantineOrphan, ...orphan },
    ],
    rollback: {
      restoredFrom: OBJECTS.quarantineChat,
      restoredTo: OBJECTS.private,
      oldPublicGet: 404,
      referencePublicUrl: null,
      bytesAndHash: mapped,
    },
    limitations: [
      'Fixture public GET is a local filesystem oracle, not a live Supabase bucket policy or CDN proof.',
      'Previously downloaded or externally cached bytes cannot be recalled.',
      'Real pending signed-upload tickets require expiry or an independently proven revocation before live cutover.',
      'No real database transaction, cloud object, user account, or live migration was used.',
    ],
  };
  assert(Object.values(result.checks).every(Boolean));
  await writeJson(join(evidenceRoot, 'migration-dry-run.json'), result);
  return { evidenceRoot, result };
}

async function existsDirectory(target) {
  try {
    await access(target);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argument = process.argv[2];
  const runId = `run-${new Date().toISOString().replace(/[-:.]/g, '').replace('T', '-').replace('Z', 'Z')}-migration`;
  const root = argument
    ? resolve(argument)
    : join(REPO_ROOT, 'output-evidence', 'security', 'day-132', runId);
  runMigrationFixture(root).then(({ evidenceRoot, result }) => {
    process.stdout.write(`${JSON.stringify({ evidenceRoot, verdict: result.verdict, checks: result.checks })}\n`);
  }).catch((error) => {
    process.stderr.write(`${error?.stack ?? error}\n`);
    process.exitCode = 1;
  });
}
