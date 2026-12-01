import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { makeProviderPng } from '../../../backend/scripts/day137-provider-fixture.mjs';
import { validateFinalProviderCase } from './day137-final-provider-oracle-r24.mjs';

const requireBackend = createRequire(new URL('../../../backend/package.json', import.meta.url));
requireBackend('tsx/cjs');
const { createRescueMediaService } = requireBackend('./src/services/rescue/rescue-media-service.ts');
const { PrismaRescueRepository } = requireBackend('./src/features/rescue/persistence/prisma-rescue-repository.ts');
const { sanitizeRescueMedia } = requireBackend('./src/infrastructure/rescue-media-sanitizer.ts');
const user = '11111111-1111-4111-8111-111111111111', media = '22222222-2222-4222-8222-222222222222';
const now = new Date('2026-10-06T09:00:00.000Z');
const bytes = makeProviderPng();
const hash = b => createHash('sha256').update(b).digest('hex');
const sanitized = sanitizeRescueMedia({ bytes, declaredMimeType: 'image/png' });

// Offline compatibility proof ONLY. Real service/sanitizer/repository mapping,
// synthetic storage and transaction transport. No SQL/cloud acceptance claim.
async function nativeComplete() {
  let mediaRow = {
    id: media, ownerUserId: user, purpose: 'pet_profile', mimeType: 'image/png',
    sizeBytes: BigInt(bytes.length), sha256: hash(bytes), status: 'requested',
    storageKey: user + '/' + media + '/original.png', verificationVersion: 0,
    createdAt: now, updatedAt: now, width: null, height: null,
    uploadSession: { uploadExpiresAt: new Date(now.getTime() + 3600000) },
  };
  let uploadRow;
  const tx = {
    $queryRaw: async () => [],
    mediaAsset: {
      findUnique: async () => mediaRow,
      update: async ({ data }) => {
        mediaRow = { ...mediaRow, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) };
        return mediaRow;
      },
    },
    mediaUploadSession: { update: async ({ data }) => { uploadRow = data; return data; } },
  };
  const repository = new PrismaRescueRepository({});
  // Exercise the production repository's completion body, without a real DB.
  repository.executeCommand = async (_idempotency, _status, operation) => operation(tx);
  repository.findIdempotencyResponse = async () => undefined;
  repository.findOwnedMediaUpload = async () => ({
    media: { mediaId: media, ownerUserId: user, purpose: 'pet_profile', mimeType: 'image/png', sizeBytes: bytes.length, sha256: hash(bytes), status: 'requested', storageKey: mediaRow.storageKey, createdAt: now.toISOString(), updatedAt: now.toISOString() },
    session: { mediaId: media, stagingStorageKey: mediaRow.storageKey, uploadExpiresAt: new Date(now.getTime() + 3600000).toISOString() },
  });
  const storage = {
    readStagingObject: async () => bytes,
    writePublicObject: async (_key, derivative) => { assert.deepEqual(derivative, sanitized.bytes); return 'https://fixture.invalid/public.png'; },
    deleteStagingObject: async () => undefined,
  };
  const service = createRescueMediaService({ repository, storage, now: () => now, featureAvailability: { rescueBrowse: false, rescueCreate: false } });
  const dto = await service.completeUpload(user, media, { sha256: hash(bytes) }, 'offline-native-size-contract');
  assert.equal(Number(uploadRow.detectedSizeBytes), sanitized.originalSizeBytes);
  assert.equal(Object.hasOwn(dto, 'width'), false); assert.equal(Object.hasOwn(dto, 'height'), false);
  return { dto, mediaRow, uploadRow };
}

function caseFromNative({ dto, mediaRow, uploadRow }) {
  const sqlBefore = Object.fromEntries(['media_assets', 'media_upload_sessions', 'idempotency_records', ...Array.from({ length: 25 }, (_, i) => 'fixture_table_' + i)].map(t => [t, { count: 0, contentHash: 'synthetic' }]));
  const sqlAfter = structuredClone(sqlBefore); sqlAfter.idempotency_records.count = 1;
  return {
    canonicalRequirementId: 'D137-C054-owner_adopter-baseline', verdict: 'PASS',
    startedAt: now.toISOString(), endedAt: now.toISOString(), sqlBefore, sqlAfter,
    actions: [{ role: 'owner_adopter', method: 'POST', url: '/media/uploads/' + media + '/complete', status: 200, startedAt: now.toISOString(), endedAt: now.toISOString(), headers: { cacheControl: 'no-store' }, body: { data: dto } }],
    native: {
      callerUserId: user,
      mediaRow: { id: media, owner_user_id: user, purpose: mediaRow.purpose, mime_type: mediaRow.mimeType, size_bytes: Number(mediaRow.sizeBytes), sha256: mediaRow.sha256, status: mediaRow.status, verification_version: mediaRow.verificationVersion, storage_key: mediaRow.storageKey, public_url: mediaRow.publicUrl, created_at: mediaRow.createdAt.toISOString(), width: mediaRow.width, height: mediaRow.height },
      uploadSession: { media_id: media, sanitized_sha256: uploadRow.sanitizedSha256, detected_size_bytes: Number(uploadRow.detectedSizeBytes), sanitized_storage_key: uploadRow.sanitizedStorageKey },
      idempotencyRow: { user_id: user, response_status: 200 }, expectedStorageKey: uploadRow.sanitizedStorageKey,
      originalByteSha256: hash(bytes), originalByteCount: bytes.length, derivativeByteSha256: hash(sanitized.bytes), derivativeByteCount: sanitized.bytes.length,
      derivativeArtifact: { path: 'synthetic-unit.png', sha256: hash(sanitized.bytes), bytes: sanitized.bytes.length }, derivativeDimensions: { width: 1, height: 1 },
      metadataRemoved: true, stagingDeleted: true, sqlExpectedEffectValidated: true,
      unaffectedRowsBefore: sqlBefore, unaffectedRowsAfter: structuredClone(sqlBefore),
    },
  };
}

test('oracle accepts original byte count persisted by production completion; not derivative byte count', async () => {
  const c = caseFromNative(await nativeComplete());
  // Isolate byte-count compatibility from the separate optional-geometry check.
  c.actions[0].body.data.width = 1; c.actions[0].body.data.height = 1;
  c.native.mediaRow.width = 1; c.native.mediaRow.height = 1;
  assert.equal(validateFinalProviderCase(c), true);
});

test('oracle accepts complete native DTO with geometry absent when not persisted', async () => {
  const c = caseFromNative(await nativeComplete());
  assert.equal(validateFinalProviderCase(c), true);
});
