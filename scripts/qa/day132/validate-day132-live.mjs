import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const repo = resolve(import.meta.dirname, '..', '..', '..');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const IDs = ['D132-V01', 'D132-V02', 'D132-V03', 'D132-V04'];
const requiredChecks = {
  'D132-V01': ['authorized_upload_ticket', 'signed_staging_upload', 'complete_private', 'private_key_and_db_contract', 'attached_message', 'admin_storage_positive_control', 'proxy_a_exact_bytes', 'proxy_b_exact_bytes', 'proxy_outsider_denied', 'proxy_anon_denied', 'direct_anon_get_and_list_denied', 'direct_authenticated_outsider_get_and_list_denied', 'public_private_object_url_denied', 'admin_exact_object_list_positive_control'],
  'D132-V02': ['before_revocation_b_allowed', 'same_token_revoked_immediately', 'revoked_response_uncacheable', 'a_still_allowed', 'no_stale_public_storage_path'],
  'D132-V03': ['outsider_upload', 'parent_swap_upload', 'purpose_swap_upload', 'owner_swap_complete', 'sha_swap_complete', 'cross_thread_attach', 'cross_owner_attach', 'rejected_requests_no_db_or_outbox_side_effect', 'upload_replay_same_media', 'complete_replay_same_media', 'message_replay_no_duplicate', 'failed_swaps_did_not_change_private_object'],
  'D132-V04': ['cache_nonce_positive_control', 'legacy_public_red_control', 'migration_source_hash', 'copy_hash_and_count', 'post_delete_pre_cutover_observation', 'old_public_path_denied_before_declaring_cutover', 'migrated_proxy_a', 'migrated_proxy_b', 'migrated_proxy_outsider_denied', 'rollback_private_quarantine_hash', 'rollback_restores_private_not_public', 'public_pet_imagery_unchanged', 'public_rescue_imagery_unchanged'],
};
const err = (code) => { throw new Error(code); };

const evidenceFiles = (root) => {
  const files = [];
  const visit = (folder) => { for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.name === 'evidence-manifest.json' || entry.name === 'postgres-data') continue;
    const path = join(folder, entry.name);
    if (entry.isDirectory()) visit(path);
    else if (entry.isFile()) { const bytes = readFileSync(path); files.push({ path: relative(root, path).replaceAll('\\', '/'), bytes: bytes.length, sha256: sha(bytes) }); }
  } };
  visit(root);
  return files.sort((a, b) => a.path.localeCompare(b.path));
};

export function verifyManifest(manifest, files, run) {
  if (manifest.runId !== run || !manifest.capturedAt || !Array.isArray(manifest.files) || manifest.files.length !== files.length) err('MANIFEST_ID_OR_COUNT');
  const expected = new Map(files.map(file => [file.path, file]));
  if (expected.size !== files.length || new Set(manifest.files.map(file => file.path)).size !== files.length) err('MANIFEST_DUPLICATE');
  for (const file of manifest.files) {
    const actual = expected.get(file.path);
    if (!actual || !Number.isSafeInteger(file.bytes) || file.bytes !== actual.bytes || file.sha256 !== actual.sha256) err(`MANIFEST_MISMATCH_${file.path}`);
  }
  return { verdict: 'PASS', fileCount: files.length };
}

export function validateAcceptance(matrix, summary, readback, baseline, source) {
  if (matrix.runId !== summary.runId || matrix.projectRef !== 'qeoowayxfqyhfcgnrfnv' || summary.projectRef !== matrix.projectRef) err('RUN_OR_TARGET_MISMATCH');
  if (summary.verdict !== 'PASS' || summary.cloudCleanup !== 'PASS') err('SUMMARY_NOT_PASS');
  if (!Array.isArray(matrix.cases) || matrix.cases.length !== 4 || !Array.isArray(summary.cases) || summary.cases.length !== 4) err('CASE_COUNT_MISMATCH');
  if (new Set(matrix.cases.map(c => c.id)).size !== 4 || new Set(summary.cases.map(c => c.id)).size !== 4) err('CASE_DUPLICATE');
  for (const id of IDs) {
    const c = matrix.cases.find(item => item.id === id);
    const s = summary.cases.find(item => item.id === id);
    if (!c || !s || c.verdict !== 'PASS' || s.verdict !== 'PASS' || c.failure || s.failure || !c.startedAt || !c.endedAt) err(`CASE_NOT_PASS_${id}`);
    if (!Array.isArray(c.checks) || c.checks.length < requiredChecks[id].length || c.checks.some(check => check.pass !== true || typeof check.actual !== 'string')) err(`CHECK_NOT_PASS_${id}`);
    const names = c.checks.map(check => check.name);
    if (new Set(names).size !== names.length || requiredChecks[id].some(name => !names.includes(name))) err(`CHECK_MISSING_${id}`);
  }
  const v04 = matrix.cases.find(c => c.id === 'D132-V04');
  const red = v04.checks.find(c => c.name === 'legacy_public_red_control');
  const cutover = v04.checks.find(c => c.name === 'old_public_path_denied_before_declaring_cutover');
  const exposure = v04.checks.find(c => c.name === 'post_delete_pre_cutover_observation');
  const window = /exposureWindowMs=(\d+)/.exec(cutover.actual);
  if (!red.actual.includes('HTTP 200') || !cutover.actual.includes('HTTP 400/400') || !window || Number(window[1]) > 75000 || !exposure.actual.includes('cache=HIT')) err('CUTOVER_ORACLE_INCOMPLETE');
  if (readback.verdict !== 'DAY132_STORAGE_PREFLIGHT_PASS_READ_ONLY' || readback.projectRef !== matrix.projectRef || readback.readOnly !== true || readback.secretPrinted !== false || !readback.capturedAt) err('BUCKET_READBACK_INVALID');
  const expected = new Map([['rescue-media-staging', false], ['rescue-media-public', true], ['adoption-chat-media-private', false]]);
  if (!Array.isArray(readback.checks) || readback.checks.length !== 3 || new Set(readback.checks.map(c => c.name)).size !== 3) err('BUCKET_COUNT_INVALID');
  for (const c of readback.checks) {
    if (!expected.has(c.name) || c.exists !== true || c.configurationMatches !== true || c.public !== expected.get(c.name) || c.fileSizeLimit !== 52428800 || ['image/jpeg','image/png','image/webp','video/mp4'].some(m => !c.allowedMimeTypes?.includes(m))) err(`BUCKET_INVALID_${c.name}`);
    const prior = baseline.checks.find(b => b.name === c.name && b.exists === true);
    if (prior && (prior.public !== c.public || prior.fileSizeLimit !== c.fileSizeLimit || JSON.stringify(prior.allowedMimeTypes) !== JSON.stringify(c.allowedMimeTypes))) err(`HISTORICAL_BUCKET_MUTATED_${c.name}`);
  }
  for (const path of ['backend/src/infrastructure/rescue-media-storage.ts', 'backend/src/app.ts']) {
    if (source[path] !== baseline.sourceHashes[path]) err(`PROTECTED_SOURCE_DRIFT_${path}`);
  }
  return { verdict: 'PASS', caseCount: 4, checkCount: matrix.cases.reduce((n, c) => n + c.checks.length, 0), exposureWindowMs: Number(window[1]), protectedSourceUnchanged: true, bucketReadback: 'PASS' };
}

export function validateCleanup(matrix, cloud, local) {
  if (matrix.runId !== cloud.runId || matrix.runId !== local.runId || cloud.verdict !== 'PASS') err('CLEANUP_RUN_OR_STATUS_MISMATCH');
  if (!Array.isArray(matrix.ownedObjectKeys) || !Array.isArray(cloud.objects) || matrix.ownedObjectKeys.length !== cloud.objects.length || matrix.ownedObjectKeys.length < 5) err('CLEANUP_OBJECT_COUNT');
  const key = item => `${item.bucket}\0${item.key}`;
  if (new Set(matrix.ownedObjectKeys.map(key)).size !== matrix.ownedObjectKeys.length) err('OWNERSHIP_DUPLICATE');
  const owned = new Set(matrix.ownedObjectKeys.map(key));
  if (cloud.objects.some(o => !owned.has(key(o)) || o.removed !== true || o.readbackDenied !== true || o.error)) err('OBJECT_CLEANUP_INCOMPLETE');
  if (!matrix.ownedSyntheticAuthUserId || cloud.authUser?.id !== matrix.ownedSyntheticAuthUserId || cloud.authUser.removed !== true || cloud.authUser.readbackDenied !== true) err('AUTH_CLEANUP_INCOMPLETE');
  if (local.runnerExit !== 0 || Object.entries({ redisStopped: true, postgresStopped: true, portsReleased: true, localDatabaseDeleted: true }).some(([k,v]) => local.cleanup?.[k] !== v)) err('LOCAL_CLEANUP_INCOMPLETE');
  return { verdict: 'PASS', objectCount: cloud.objects.length, authUserRemoved: true, localDatabaseDeleted: true, portsReleased: true };
}

const selfTest = () => {
  const run = 'd132-test-fixture';
  const cases = IDs.map(id => ({ id, verdict: 'PASS', startedAt: 'x', endedAt: 'y', checks: requiredChecks[id].map(name => ({ name, actual: 'ok', pass: true })) }));
  const v04 = cases[3];
  v04.checks.find(c => c.name === 'legacy_public_red_control').actual = 'HTTP 200';
  v04.checks.find(c => c.name === 'post_delete_pre_cutover_observation').actual = 'HTTP 200; cache=HIT';
  v04.checks.find(c => c.name === 'old_public_path_denied_before_declaring_cutover').actual = 'HTTP 400/400; exposureWindowMs=1000';
  const matrix = { runId: run, projectRef: 'qeoowayxfqyhfcgnrfnv', cases, ownedObjectKeys: [{ bucket: 'x', key: 'a' },{ bucket: 'x', key: 'b' },{ bucket: 'x', key: 'c' },{ bucket: 'x', key: 'd' },{ bucket: 'x', key: 'e' }], ownedSyntheticAuthUserId: 'fixture' };
  const summary = { runId: run, projectRef: matrix.projectRef, verdict: 'PASS', cloudCleanup: 'PASS', cases: IDs.map(id => ({ id, verdict: 'PASS' })) };
  const checks = [['rescue-media-staging',false],['rescue-media-public',true],['adoption-chat-media-private',false]].map(([name, visibility]) => ({ name, exists: true, configurationMatches: true, public: visibility, fileSizeLimit: 52428800, allowedMimeTypes: ['image/jpeg','image/png','image/webp','video/mp4'] }));
  const readback = { verdict: 'DAY132_STORAGE_PREFLIGHT_PASS_READ_ONLY', projectRef: matrix.projectRef, readOnly: true, secretPrinted: false, capturedAt: 'z', checks };
  const baseline = { checks: checks.slice(0,2), sourceHashes: { 'backend/src/infrastructure/rescue-media-storage.ts': 'a', 'backend/src/app.ts': 'b' } };
  const source = { ...baseline.sourceHashes };
  const cloud = { runId: run, verdict: 'PASS', objects: matrix.ownedObjectKeys.map(o => ({ ...o, removed: true, readbackDenied: true })), authUser: { id: 'fixture', removed: true, readbackDenied: true } };
  const local = { runId: run, runnerExit: 0, cleanup: { redisStopped: true, postgresStopped: true, portsReleased: true, localDatabaseDeleted: true } };
  validateAcceptance(matrix, summary, readback, baseline, source);
  validateCleanup(matrix, cloud, local);
  let rejected = 0;
  const reject = (fn) => { try { fn(); } catch { rejected += 1; return; } err('NEGATIVE_FIXTURE_ACCEPTED'); };
  reject(() => validateAcceptance({ ...matrix, cases: cases.slice(1) }, summary, readback, baseline, source));
  reject(() => validateAcceptance({ ...matrix, cases: cases.map((c,i) => i===0 ? { ...c, checks: c.checks.filter(x => x.name !== 'proxy_a_exact_bytes') } : c) }, summary, readback, baseline, source));
  reject(() => validateAcceptance(matrix, { ...summary, cases: summary.cases.map((c,i) => i===1 ? { ...c, verdict: 'NOT_RUN' } : c) }, readback, baseline, source));
  reject(() => validateAcceptance(matrix, summary, { ...readback, checks: readback.checks.map((c,i) => i===2 ? { ...c, public: true } : c) }, baseline, source));
  reject(() => validateAcceptance(matrix, summary, readback, baseline, { ...source, 'backend/src/app.ts': 'tampered' }));
  reject(() => validateCleanup(matrix, { ...cloud, objects: cloud.objects.slice(1) }, local));
  reject(() => validateCleanup(matrix, cloud, { ...local, cleanup: { ...local.cleanup, portsReleased: false } }));
  const manifestFile = { path: 'proof.json', bytes: 2, sha256: 'a'.repeat(64) };
  const manifest = { runId: run, capturedAt: 'z', files: [manifestFile] };
  verifyManifest(manifest, [manifestFile], run);
  reject(() => verifyManifest(manifest, [{ ...manifestFile, bytes: 3 }], run));
  reject(() => verifyManifest(manifest, [{ ...manifestFile, sha256: 'b'.repeat(64) }], run));
  reject(() => verifyManifest({ ...manifest, files: [manifestFile, manifestFile] }, [manifestFile], run));
  process.stdout.write(JSON.stringify({ verdict: 'DAY132_VALIDATOR_SELF_TEST_PASS', positiveFixtures: 3, rejectedNegativeFixtures: rejected }) + '\n');
};

const run = process.argv[2];
if (run === '--self-test') selfTest();
else if (run === '--verify-manifest') {
  const id = process.argv[3];
  if (!/^d132-[a-z0-9-]{8,60}$/.test(id ?? '')) err('RUN_ID_INVALID');
  const root = join(repo, 'output-evidence', 'security', 'day-132', id);
  const manifest = readJson(join(root, 'evidence-manifest.json'));
  const result = verifyManifest(manifest, evidenceFiles(root), id);
  process.stdout.write(JSON.stringify({ verdict: 'DAY132_MANIFEST_VERIFY_PASS', runId: id, files: result.fileCount }) + '\n');
}
else {
  if (!/^d132-[a-z0-9-]{8,60}$/.test(run ?? '')) err('RUN_ID_INVALID');
  const root = join(repo, 'output-evidence', 'security', 'day-132', run);
  const files = ['live-matrix.json','acceptance-summary.json','cloud-cleanup.json','environment-cleanup.json','bucket-readback.json'];
  if (files.some(name => !existsSync(join(root,name)))) err('REQUIRED_ARTIFACT_MISSING');
  const [matrix,summary,cloud,local,readback] = files.map(name => readJson(join(root,name)));
  const baseline = readJson(join(repo,'output-evidence','security','day-132','prelaunch-main-readonly-20260924','storage-preflight.json'));
  const source = Object.fromEntries(['backend/src/infrastructure/rescue-media-storage.ts','backend/src/app.ts'].map(path => [path, sha(readFileSync(join(repo,path)))]));
  let acceptance, cleanup;
  try { acceptance = validateAcceptance(matrix,summary,readback,baseline,source); } catch(e) { acceptance = { verdict: 'FAIL', reason: e.message }; }
  try { cleanup = validateCleanup(matrix,cloud,local); } catch(e) { cleanup = { verdict: 'FAIL', reason: e.message }; }
  writeFileSync(join(root,'acceptance-validation.json'), `${JSON.stringify({ runId: run, ...acceptance, capturedAt: new Date().toISOString() },null,2)}\n`);
  writeFileSync(join(root,'cleanup-validation.json'), `${JSON.stringify({ runId: run, ...cleanup, capturedAt: new Date().toISOString() },null,2)}\n`);
  if (acceptance.verdict !== 'PASS' || cleanup.verdict !== 'PASS') err(`VALIDATION_FAIL:${acceptance.reason ?? ''}:${cleanup.reason ?? ''}`);
  const manifest = evidenceFiles(root);
  writeFileSync(join(root,'evidence-manifest.json'), `${JSON.stringify({ runId: run, capturedAt: new Date().toISOString(), files: manifest },null,2)}\n`);
  process.stdout.write(JSON.stringify({ verdict: 'DAY132_LIVE_VALIDATION_PASS', runId: run, files: manifest.length, checks: acceptance.checkCount, objectsCleaned: cleanup.objectCount, exposureWindowMs: acceptance.exposureWindowMs })+'\n');
}
