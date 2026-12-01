import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../../..');
const evidence = process.env.DAY137_CLEANUP_EVIDENCE_ROOT;
const legacy = process.env.DAY137_CLEANUP_IMPLEMENTATION === 'r25';
let cleanupOwnedProviderFixtures;
if (legacy) {
  const source = fs.readFileSync(path.join(root, 'backend/scripts/day137-final-provider-proof-r25.ts'), 'utf8');
  const normalized = source.replaceAll('\r\n', '\n');
  const from = normalized.indexOf('  try {\n    for (const id of guard.authIds)');
  const to = normalized.indexOf('  try {\n    await prisma.$executeRawUnsafe', from);
  assert(from >= 0 && to > from, 'EXACT_R25_CLEANUP_BLOCK_FOUND');
  const block = normalized.slice(from, to);
  // Only TypeScript type erasure; control flow and assertions are exact R25.
  const executable = block.replaceAll('([, bucket]: any)', '([, bucket])');
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const run = new AsyncFunction('cloud', 'guard', 'buckets', 'journal', 'write', 'cleanup', 'assert', 'process', 'safeError', executable);
  cleanupOwnedProviderFixtures = async options => {
    const cleanup = { runId: options.runId, auth: [], objects: [], verdict: 'NOT_RUN' };
    const localProcess = { exitCode: 0 };
    await run(options.cloud, options.guard, options.buckets, options.journal, options.write, cleanup, assert, localProcess, options.safeError);
    return cleanup;
  };
  if (evidence) {
    fs.mkdirSync(evidence, { recursive: true });
    fs.writeFileSync(path.join(evidence, 'r25-exact-cleanup-block.txt'), block);
    fs.writeFileSync(path.join(evidence, 'r25-extraction.json'), JSON.stringify({
      source: 'backend/scripts/day137-final-provider-proof-r25.ts',
      sourceSha256: createHash('sha256').update(source).digest('hex'),
      normalizedBlockSha256: createHash('sha256').update(block).digest('hex'),
      sourceStartLine: normalized.slice(0, from).split('\n').length,
      sourceEndLine: normalized.slice(0, to).split('\n').length - 1,
      typeErasureOnly: '([, bucket]: any) -> ([, bucket])',
      providerCalls: 0,
    }, null, 2) + '\n');
  }
} else {
  ({ cleanupOwnedProviderFixtures } = await import('../../../backend/scripts/day137-provider-cleanup-r26.mjs'));
}

function fixture({ inject, known = 5, nativeStagingDelete = true } = {}) {
  const ids = Array.from({ length: 5 }, (_, i) => `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`);
  const buckets = ['synthetic-staging', 'synthetic-public'];
  const keys = ['owned-user/owned-media/original.png', 'pet_profile/owned-media/owned-complete/public.png'];
  const guard = { authIds: new Set(ids.slice(0, known)), attemptedEmails: new Set(ids.map((_, i) => `synthetic-${i}@pawmate.test`)), objects: new Map(keys.map((key, i) => [key, buckets[i]])) };
  const remaining = new Set(ids.slice(0, known)), objects = new Set(nativeStagingDelete ? [keys[1]] : keys);
  const journal = Array.from({ length: 32 }, (_, i) => ({ ordinal: i + 1, operation: 'synthetic_ordinary', cleanup: false }));
  if (nativeStagingDelete) journal[0] = { ordinal: 1, operation: 'owned_object_delete', path: '/storage/v1/object/' + buckets[0], status: 200, cleanup: false };
  const ledger = [], writes = []; let fatal;
  const providerError = status => Object.assign(new Error('SYNTHETIC_PROVIDER_ERROR'), { name: 'AuthApiError', __isAuthError: true, status });
  async function invoke(operation, resource, success) {
    const call = { operation, resource }; ledger.push(call);
    const j = { ordinal: journal.length + 1, operation, resource, cleanup: true }; journal.push(j);
    const action = inject?.(call, ledger);
    if (action?.fatal) fatal = new Error(action.fatal);
    if (action?.effect) success();
    if (action?.throw) { j.error = String(action.throw); throw action.throw; }
    if (action?.status) { j.status = action.status; return { data: operation === 'auth_owned_readback' ? { user: null } : null, error: providerError(action.status) }; }
    j.status = operation === 'auth_owned_readback' && !remaining.has(resource) ? 404 : 200;
    return success();
  }
  const cloud = { auth: { admin: {
    deleteUser: id => invoke('auth_owned_delete', id, () => { remaining.delete(id); return { data: {}, error: null }; }),
    getUserById: id => invoke('auth_owned_readback', id, () => ({ data: { user: remaining.has(id) ? { id } : null }, error: remaining.has(id) ? null : providerError(404) })),
  } }, storage: { from: bucket => ({
    remove: supplied => { assert.equal(supplied.length, 1); assert.equal(guard.objects.get(supplied[0]), bucket); return invoke('owned_object_delete', supplied[0], () => { objects.delete(supplied[0]); return { data: [], error: null }; }); },
    list: (prefix, options) => { assert.equal(options.limit, 10); const key = keys.find(k => k.slice(0, k.lastIndexOf('/')) === prefix); assert.equal(guard.objects.get(key), bucket); return invoke('owned_objects_readback', key, () => ({ data: objects.has(key) ? [{ name: key.split('/').at(-1) }] : [], error: null })); },
  }) } };
  const options = { runId: 'synthetic-cleanup-r26', guard, cloud, buckets, journal,
    write: (name, value) => { assert.equal(name, 'provider-cleanup.json'); writes.push(structuredClone(value)); },
    safeError: error => String(error), fatalCheck: () => { if (fatal) throw fatal; } };
  return { ids, keys, buckets, guard, cloud, journal, ledger, writes, options, remaining };
}

function retain(name, f, result) {
  if (!evidence) return;
  fs.mkdirSync(evidence, { recursive: true });
  fs.writeFileSync(path.join(evidence, `${legacy ? 'red-r25' : 'green-r26'}-${name}.json`), JSON.stringify({
    evidenceType: 'LOCAL_SYNTHETIC_NO_PROVIDER_CALLS', providerCalls: 0, result, ledger: f.ledger, writes: f.writes,
  }, null, 2) + '\n');
}

test('regression: first recoverable delete error still attempts later owned Auth and both object readbacks, remains BLOCKED', async () => {
  const f = fixture({ inject: call => call.operation === 'auth_owned_delete' && call.resource.endsWith('000001') ? { status: 503 } : undefined });
  const result = await cleanupOwnedProviderFixtures(f.options); retain('first-delete-error', f, result);
  assert.equal(result.verdict, 'BLOCKED');
  assert.deepEqual(f.ledger.filter(c => c.operation === 'auth_owned_delete').map(c => c.resource), f.ids, 'ALL_FIVE_OWNED_AUTH_DELETES_MUST_BE_ATTEMPTED');
  assert.deepEqual(f.ledger.filter(c => c.operation === 'auth_owned_readback').map(c => c.resource), f.ids);
  assert.deepEqual(f.ledger.filter(c => c.operation === 'owned_objects_readback').map(c => c.resource), f.keys);
  assert.equal(f.ledger.filter(c => c.operation === 'owned_object_delete').length, 1);
  assert.equal(f.ledger.length, 13); assert(result.errors.length >= 1); assert(f.writes.length > 1);
});

test('happy path preserves 13 cleanup calls, exact owned readback and total synthetic journal 45', async () => {
  const f = fixture(), result = await cleanupOwnedProviderFixtures(f.options); retain('happy-path', f, result);
  assert.equal(result.verdict, 'PASS_EXACT_OWNED_CLEANUP'); assert.equal(result.cloudCalls, 45);
  assert.equal(result.auth.length, 5); assert.equal(result.objects.length, 2); assert.equal(result.cleanupCalls, 13);
  assert(result.auth.concat(result.objects).every(row => row.remaining === 0)); assert.equal(result.errors.length, 0);
  assert.equal(f.ledger.length, 13); assert.equal(f.writes.at(-1).verdict, result.verdict);
});

test('failed delete remains BLOCKED even when independent readback says absent', async () => {
  const f = fixture({ inject: call => call.operation === 'auth_owned_delete' && call.resource.endsWith('000001') ? { status: 503, effect: true } : undefined });
  const result = await cleanupOwnedProviderFixtures(f.options); retain('failed-delete-absent', f, result);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.auth[0].remaining, 0);
  assert.equal(result.auth[0].delete.status, 'ERROR'); assert.equal(result.auth[0].readback.status, 'PASS');
  assert.equal(result.errors[0].operation, 'auth_owned_delete'); assert.equal(f.ledger.length, 13);
});

test('known provider SDK rejection continues bounded cleanup without a retry', async () => {
  const sdkError = Object.assign(new Error('SYNTHETIC_SDK_NETWORK_ERROR'), { name: 'StorageUnknownError', __isStorageError: true });
  const f = fixture({ inject: call => call.operation === 'owned_object_delete' ? { throw: sdkError } : undefined });
  const result = await cleanupOwnedProviderFixtures(f.options);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(f.ledger.length, 13);
  assert.equal(f.ledger.filter(c => c.operation === 'owned_object_delete').length, 1);
  assert.equal(f.ledger.filter(c => c.operation === 'owned_objects_readback').length, 2);
});

test('provider readback error continues to later owned resources but never proves absence', async () => {
  const f = fixture({ inject: call => call.operation === 'auth_owned_readback' && call.resource.endsWith('000001') ? { status: 503 } : undefined });
  const result = await cleanupOwnedProviderFixtures(f.options);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.auth[0].remaining, null); assert.equal(f.ledger.length, 13);
});

test('unknown Auth creation is BLOCKED after cleaning only known owned IDs; no broad discovery', async () => {
  const f = fixture({ known: 4 }), result = await cleanupOwnedProviderFixtures(f.options); retain('unknown-auth-creation', f, result);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(f.ledger.length, 11);
  assert.equal(result.auth.length, 4); assert(result.errors.some(e => e.error.includes('UNCERTAIN_AUTH_CREATION')));
});

for (const message of ['REQUEST_BUDGET', 'OWNED_AUTH_ID', 'CLOUD_OPERATION_FORBIDDEN', 'AUTHORITY_PENDING']) {
  test(`fatal ${message} stops immediately; no later owned provider dispatch`, async () => {
    const f = fixture({ inject: call => call.operation === 'auth_owned_delete' ? { throw: new Error(message) } : undefined });
    const result = await cleanupOwnedProviderFixtures(f.options);
    assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.halted, true); assert.equal(f.ledger.length, 1);
    assert.equal(result.errors[0].fatal, true);
  });
}

test('SDK-wrapped fatal guard error is recovered from caller latch and halts branch', async () => {
  const f = fixture({ inject: call => call.operation === 'auth_owned_delete' ? { status: 503, fatal: 'OWNED_AUTH_ID' } : undefined });
  const result = await cleanupOwnedProviderFixtures(f.options); retain('masked-fatal-guard', f, result);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.halted, true); assert.equal(f.ledger.length, 1);
  assert(result.errors[0].error.includes('OWNED_AUTH_ID'));
});

test('provider authority error is fatal even without transport latch', async () => {
  const f = fixture({ inject: call => call.operation === 'auth_owned_delete' ? { status: 403 } : undefined });
  const result = await cleanupOwnedProviderFixtures(f.options);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.halted, true); assert.equal(f.ledger.length, 1);
});

test('unknown non-SDK failure halts instead of widening recoverable classification', async () => {
  const f = fixture({ inject: () => ({ throw: new TypeError('SYNTHETIC_UNKNOWN_FAILURE') }) });
  const result = await cleanupOwnedProviderFixtures(f.options);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.halted, true); assert.equal(f.ledger.length, 1);
});

test('invalid owned object bucket halts before provider calls', async () => {
  const f = fixture(); f.guard.objects.set(f.keys[1], 'foreign-bucket');
  const result = await cleanupOwnedProviderFixtures(f.options);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.halted, true); assert.equal(f.ledger.length, 0);
});

test('missing earlier staging delete cannot expand the 13call cleanup reserve', async () => {
  const f = fixture({ nativeStagingDelete: false }), result = await cleanupOwnedProviderFixtures(f.options); retain('cap-not-expanded', f, result);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.halted, true); assert.equal(f.ledger.length, 13);
  assert(result.errors.some(e => e.error.includes('CLEANUP_CALL_CAP')));
});

test('empty known ownership emits no request; exact no-attempt creation state can pass', async () => {
  const f = fixture({ known: 0 }); f.guard.attemptedEmails.clear(); f.guard.objects.clear();
  const result = await cleanupOwnedProviderFixtures(f.options);
  assert.equal(result.verdict, 'PASS_EXACT_OWNED_CLEANUP'); assert.equal(f.ledger.length, 0);
});

test('fatalCheck is required; missing fatal latch cannot authorize cleanup', async () => {
  const f = fixture(); delete f.options.fatalCheck;
  const result = await cleanupOwnedProviderFixtures(f.options);
  assert.equal(result.verdict, 'BLOCKED'); assert.equal(result.halted, true); assert.equal(f.ledger.length, 0);
});
