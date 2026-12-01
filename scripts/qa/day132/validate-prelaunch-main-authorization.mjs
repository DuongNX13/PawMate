import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const EXPECTED_PROJECT_REF = 'qeoowayxfqyhfcgnrfnv';
const EXPECTED_URL = `https://${EXPECTED_PROJECT_REF}.supabase.co/`;
const EXPECTED_BUCKET = 'adoption-chat-media-private';
const EXPECTED_LIMIT = 50 * 1024 * 1024;
const EXPECTED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
];

const exactKeys = (value, keys, code) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(code);
  }
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  if (
    actual.length !== expected.length ||
    actual.some((key, index) => key !== expected[index])
  ) {
    throw new Error(code);
  }
};

const nonEmpty = (value, code) => {
  if (typeof value !== 'string' || value.trim().length < 8 || value.length > 240) {
    throw new Error(code);
  }
};

const assertExactSet = (actual, expected, code) => {
  if (!Array.isArray(actual)) throw new Error(code);
  const left = [...actual].sort();
  const right = [...expected].sort();
  if (
    left.length !== right.length ||
    left.some((entry, index) => entry !== right[index])
  ) {
    throw new Error(code);
  }
};

export function validatePrelaunchMainAuthorization(manifest) {
  exactKeys(
    manifest,
    ['schemaVersion', 'target', 'authorization', 'scope', 'privateBucket'],
    'INVALID_MANIFEST_SHAPE',
  );
  if (manifest.schemaVersion !== 1) throw new Error('UNSUPPORTED_SCHEMA');

  exactKeys(
    manifest.target,
    ['projectRef', 'supabaseUrl', 'classification', 'owner'],
    'INVALID_TARGET_SHAPE',
  );
  if (
    manifest.target.projectRef !== EXPECTED_PROJECT_REF ||
    manifest.target.supabaseUrl !== EXPECTED_URL
  ) {
    throw new Error('TARGET_MISMATCH');
  }
  if (manifest.target.classification !== 'prelaunch_main_no_real_user_data') {
    throw new Error('PRELAUNCH_CLASSIFICATION_REQUIRED');
  }
  nonEmpty(manifest.target.owner, 'MISSING_OWNER');

  exactKeys(
    manifest.authorization,
    [
      'approvalRef',
      'bucketCreationApprovalRef',
      'existingAuthUsersUntouched',
      'existingObjectsUntouched',
    ],
    'INVALID_AUTHORIZATION_SHAPE',
  );
  nonEmpty(manifest.authorization.approvalRef, 'MISSING_APPROVAL_REF');
  nonEmpty(
    manifest.authorization.bucketCreationApprovalRef,
    'BUCKET_CREATION_APPROVAL_REQUIRED',
  );
  if (
    manifest.authorization.existingAuthUsersUntouched !== true ||
    manifest.authorization.existingObjectsUntouched !== true
  ) {
    throw new Error('EXISTING_DATA_MUST_REMAIN_UNTOUCHED');
  }

  exactKeys(
    manifest.scope,
    [
      'day',
      'syntheticOnly',
      'deleteOnlyRunOwned',
      'policyMutation',
      'existingBucketMutation',
      'existingObjectMutation',
      'createPrivateBucketOnly',
    ],
    'INVALID_SCOPE_SHAPE',
  );
  if (
    manifest.scope.day !== 'D132' ||
    manifest.scope.syntheticOnly !== true ||
    manifest.scope.deleteOnlyRunOwned !== true ||
    manifest.scope.policyMutation !== false ||
    manifest.scope.existingBucketMutation !== false ||
    manifest.scope.existingObjectMutation !== false ||
    manifest.scope.createPrivateBucketOnly !== EXPECTED_BUCKET
  ) {
    throw new Error('UNSAFE_SCOPE');
  }

  exactKeys(
    manifest.privateBucket,
    ['name', 'public', 'fileSizeLimit', 'allowedMimeTypes'],
    'INVALID_BUCKET_SHAPE',
  );
  if (
    manifest.privateBucket.name !== EXPECTED_BUCKET ||
    manifest.privateBucket.public !== false ||
    manifest.privateBucket.fileSizeLimit !== EXPECTED_LIMIT
  ) {
    throw new Error('PRIVATE_BUCKET_CONTRACT_MISMATCH');
  }
  assertExactSet(
    manifest.privateBucket.allowedMimeTypes,
    EXPECTED_MIME_TYPES,
    'PRIVATE_BUCKET_MIME_MISMATCH',
  );

  return Object.freeze({
    verdict: 'PRELAUNCH_MAIN_AUTHORIZATION_PASS_LOCAL',
    projectRef: EXPECTED_PROJECT_REF,
    cloudVerified: false,
    liveCasesAuthorized: false,
    requiredNextProof:
      'Read back exact target and bucket settings, then run V01-V04 using verify_existing and run-owned fixtures.',
  });
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    if (process.argv.length !== 3) throw new Error('MANIFEST_PATH_REQUIRED');
    const manifest = JSON.parse(await readFile(process.argv[2], 'utf8'));
    process.stdout.write(
      `${JSON.stringify(validatePrelaunchMainAuthorization(manifest))}\n`,
    );
  } catch (error) {
    process.stderr.write(
      `${error instanceof SyntaxError ? 'INVALID_JSON' : error.message}\n`,
    );
    process.exitCode = 1;
  }
}
