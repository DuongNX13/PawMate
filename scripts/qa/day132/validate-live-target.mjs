import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// This is an offline gate, not proof that a declared project is disposable.
const productionRefs = new Set(['qeoowayxfqyhfcgnrfnv']);
const projectRefPattern = /^[a-z0-9]{20}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const bucketPattern = /^[a-z0-9][a-z0-9_-]{2,62}$/;

function fail(code) {
  const error = new Error(code);
  error.code = code;
  throw error;
}

function exactObject(value, keys, code) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) fail(code);
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) fail(code);
}

function nonEmptyString(value, code) {
  if (typeof value !== 'string' || value.trim().length < 3 || value.length > 160) fail(code);
}

export function validateLiveTargetManifest(manifest) {
  exactObject(manifest, ['schemaVersion', 'target', 'scope', 'fixture'], 'INVALID_MANIFEST_SHAPE');
  if (manifest.schemaVersion !== 1) fail('UNSUPPORTED_SCHEMA');

  const { target, scope, fixture } = manifest;
  exactObject(target, ['projectRef', 'supabaseUrl', 'owner', 'approvalRef', 'disposable', 'noRealUserData'], 'INVALID_TARGET_SHAPE');
  if (typeof target.projectRef !== 'string' || !projectRefPattern.test(target.projectRef)) fail('INVALID_PROJECT_REF');
  if (productionRefs.has(target.projectRef)) fail('PRODUCTION_TARGET_DENIED');

  let url;
  try {
    url = new URL(target.supabaseUrl);
  } catch {
    fail('INVALID_SUPABASE_URL');
  }
  if (productionRefs.has(url.hostname.split('.')[0])) fail('PRODUCTION_TARGET_DENIED');
  if (url.protocol !== 'https:' || url.href !== `https://${target.projectRef}.supabase.co/`) {
    fail('TARGET_URL_MISMATCH');
  }
  nonEmptyString(target.owner, 'MISSING_OWNER');
  nonEmptyString(target.approvalRef, 'MISSING_APPROVAL_REF');
  if (target.disposable !== true || target.noRealUserData !== true) fail('DISPOSABLE_ATTESTATION_REQUIRED');

  exactObject(scope, ['day', 'syntheticOnly', 'deleteOnlyRunOwned', 'bucketWideMutation'], 'INVALID_SCOPE_SHAPE');
  if (scope.day !== 'D132' || scope.syntheticOnly !== true || scope.deleteOnlyRunOwned !== true || scope.bucketWideMutation !== false) {
    fail('UNSAFE_SCOPE');
  }

  exactObject(fixture, ['runId', 'provenanceRef', 'actorIds', 'threadId', 'buckets'], 'INVALID_FIXTURE_SHAPE');
  if (typeof fixture.runId !== 'string' || !/^d132-[a-z0-9-]{8,64}$/.test(fixture.runId)) fail('INVALID_RUN_ID');
  nonEmptyString(fixture.provenanceRef, 'MISSING_PROVENANCE_REF');
  exactObject(fixture.actorIds, ['a', 'b', 'outsider'], 'INVALID_ACTOR_SHAPE');
  const actors = Object.values(fixture.actorIds);
  if (!actors.every((id) => typeof id === 'string' && uuidPattern.test(id)) || new Set(actors).size !== 3) fail('INVALID_ACTORS');
  if (typeof fixture.threadId !== 'string' || !uuidPattern.test(fixture.threadId) || actors.includes(fixture.threadId)) fail('INVALID_THREAD_ID');
  exactObject(fixture.buckets, ['staging', 'privateChat', 'public'], 'INVALID_BUCKET_SHAPE');
  const buckets = Object.values(fixture.buckets);
  if (!buckets.every((name) => typeof name === 'string' && bucketPattern.test(name)) || new Set(buckets).size !== 3) {
    fail('INVALID_BUCKETS');
  }

  return Object.freeze({
    verdict: 'PREFLIGHT_PASS_LOCAL',
    projectRef: target.projectRef,
    cloudVerified: false,
    liveCasesAuthorized: false,
    nextRequiredProof: 'Independent project/bucket identity, no-real-data status, owner approval and backend effective target readback.',
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    if (process.argv.length !== 3) fail('MANIFEST_PATH_REQUIRED');
    const manifest = JSON.parse(await readFile(process.argv[2], 'utf8'));
    console.log(JSON.stringify(validateLiveTargetManifest(manifest)));
  } catch (error) {
    console.error(error.code || (error instanceof SyntaxError ? 'INVALID_JSON' : 'PREFLIGHT_FAILED'));
    process.exitCode = 1;
  }
}
