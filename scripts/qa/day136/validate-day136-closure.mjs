import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const tables = [
  'users','notification_preferences','privacy_defaults','sessions','pets',
  'vets','vet_services','reviews','review_helpful_votes','review_reports',
  'health_records','reminders','notifications','rescue_case_drafts','rescue_cases',
  'rescue_case_private_locations','media_assets','idempotency_records','outbox_events',
  'media_upload_sessions','rescue_comments','rescue_status_events','adoption_listings',
  'adoption_decisions','adoption_requests','adoption_chat_threads',
  'adoption_chat_participants','adoption_chat_messages',
];
export const roles = ['anon','authenticated','service_role','pawmate_runtime',
  'pawmate_scheduler','pawmate_reminder_worker'];
export const operations = ['SELECT','INSERT','UPDATE','DELETE'];
export const expectedAllow = (role, table, operation) => role === 'pawmate_runtime' ||
  (role === 'pawmate_reminder_worker' &&
    ((table === 'reminders' && ['SELECT','UPDATE'].includes(operation)) ||
     (table === 'notifications' && ['SELECT','INSERT','UPDATE'].includes(operation))));

export function validateInventory(data) {
  if (data?.marker !== 'DAY136_CLOUD_DIRECT_ROLE_PROBE_INVENTORY' ||
    data.status !== 'PASS' || data.table_count !== 28 || data.role_count !== 6 ||
    data.operation_count !== 4 || data.probe_count !== 672 ||
    data.runtime_policy_count !== 28 || data.application_rows_mutated !== 0 ||
    !Array.isArray(data.results) || data.results.length !== 672) return false;
  const rows = new Map(data.results.map(row => [row.id, row]));
  if (rows.size !== 672) return false;
  for (const role of roles) for (const table of tables) for (const operation of operations) {
    const row = rows.get(`${role}:${table}:${operation}`);
    const allow = expectedAllow(role, table, operation);
    if (!row || row.role !== role || row.table !== table || row.operation !== operation ||
      row.expected !== (allow ? 'ALLOW' : 'DENY') ||
      row.actual_sqlstate !== (allow ? '00000' : '42501') ||
      row.affected_rows !== 0 || row.verdict !== 'PASS') return false;
  }
  return true;
}

export function validateFutureDefaults(data) {
  return Array.isArray(data?.future_function_defaults) && data.future_function_defaults.length > 0 &&
    data.future_function_defaults.every(row => typeof row.owner_name === 'string' && row.global_public_execute === false);
}

export function validateEffectivePrivileges(data) {
  if (!Array.isArray(data?.effective_table_privileges) || data.effective_table_privileges.length !== 672) return false;
  const rows = new Map(data.effective_table_privileges.map(r => [`${r.role_name}:${r.relname}:${r.operation}`, r]));
  if (rows.size !== 672) return false;
  for (const role of roles) for (const table of tables) for (const operation of operations) {
    const row = rows.get(`${role}:${table}:${operation}`);
    const allow = expectedAllow(role, table, operation);
    if (!row || row.table_privilege !== allow || row.any_column_privilege !== allow) return false;
  }
  return true;
}

export function validateCleanup(data) {
  return data && Object.keys(data).length > 0 && Object.values(data).every(value => value === true);
}

export function validateRedisCleanup(data) {
  return data?.processOwned === true && data.processStopped === true &&
    data.portReleased === true && data.dbsizeAfter === '0';
}

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const base = path.resolve(import.meta.dirname, '..', '..', '..');
function resolveInside(root, relative) {
  const full = path.resolve(root, relative);
  if (!full.startsWith(root + path.sep)) throw new Error('Artifact path escapes project');
  return full;
}
const load = (root, relative) => JSON.parse(fs.readFileSync(resolveInside(root, relative),'utf8'));
const artifact = (root, relative) => {
  const value = fs.readFileSync(resolveInside(root, relative));
  return { path: relative, bytes: value.length, sha256: sha(value) };
};
const writeJson = (root, relative, value) => fs.writeFileSync(resolveInside(root,relative), JSON.stringify(value,null,2)+'\n');

export function validateClosure(root = base) {
  const closure = 'output-evidence/security/day136/cloud-closure-20261001-r1';
  const inventory = load(root,`${closure}/inventory-role-result.json`);
  const readback = load(root,`${closure}/final-readback-v2.json`);
  const capture = load(root,`${closure}/inventory-execution-metadata.json`);
  const cloneRoot = 'output-evidence/security/day136/d136-future-defaults-20261001-r22';
  const clone = load(root,`${cloneRoot}/local-role-migration-result.json`);
  const dbRoot = 'output-evidence/security/day136/d136-db4-20260930-r2';
  const db = load(root,`${dbRoot}/db4-summary.json`);
  const redisRoot = 'output-evidence/security/day136/d136-redis-20260930-r1';
  const redis = load(root,`${redisRoot}/redis-proof-summary.json`);
  const storageRoot = 'output-evidence/security/day136/cloud-final-20260930-r1';
  const storage = load(root,`${storageRoot}/storage-acceptance-summary.json`);
  const storageCleanup = load(root,`${storageRoot}/storage-cleanup.json`);
  const representative = load(root,`${closure}/direct-role-result.json`);
  const baseline = load(root,'output-evidence/security/day135/closure-20260928-r2/final-source-manifest.json');
  const drift = baseline.files.filter(row => {
    const current = artifact(root,row.path);
    return current.bytes !== row.bytes || current.sha256 !== row.sha256;
  }).map(row => row.path);
  const checks = [];
  const check = (id, pass) => checks.push({id,pass:Boolean(pass)});
  check('dependency_d135_pass_and_hash',load(root,'docs/management/gates/D135-SECURITY-EXIT-20260928.json').decision === 'PASS' &&
    artifact(root,'docs/management/gates/D135-SECURITY-EXIT-20260928.json').sha256 === 'd45ff10304a50f3fc8841bb9fc16607e5b8cd9cf3f19fd71bda160a6b2a5b3be');
  check('baseline_source_unchanged',baseline.files.length === 1105 && drift.length === 0);
  check('cloud_inventory_672',validateInventory(inventory));
  check('column_and_table_privilege_672',validateEffectivePrivileges(readback));
  check('capture_bound_to_current_sql',capture.projectRef === 'qeoowayxfqyhfcgnrfnv' &&
    capture.sourceSha256 === artifact(root,'scripts/qa/day136/day136-cloud-inventory-role-probe.sql').sha256 &&
    capture.sourceSha256 === artifact(root,`${closure}/inventory-source-final.sql`).sha256);
  check('representative_ddl_and_worker_chain',representative.status === 'PASS' &&
    representative.probes.length === 9 && representative.probes.every(r=>r.verdict==='PASS') &&
    readback.scheduler_can_set_worker === true && readback.scheduler_inherits_worker === false);
  check('rls_and_safe_roles',readback.table_count === 28 && readback.rls_enabled_count === 28 &&
    readback.roles.length === 3 && readback.roles.every(r=>!r.rolsuper&&!r.rolcreatedb&&!r.rolcreaterole&&!r.rolreplication&&!r.rolbypassrls));
  check('existing_rpc_and_sequence_grants',readback.forbidden_function_execute.length === 0 &&
    readback.schema_matrix.every(r=>r.can_create===false) && readback.sequence_matrix.every(r=>
      r.role_name==='pawmate_runtime' ? r.usage&&r.select_privilege&&!r.update_privilege : !r.usage&&!r.select_privilege&&!r.update_privilege));
  check('clone_forward_rollback_and_policy_counterfactual',clone.verdict === 'PASS' &&
    clone.rollback.baselineDataFingerprint === clone.rollback.restoredDataFingerprint &&
    clone.rollback.baselineGrantFingerprint === clone.rollback.restoredGrantFingerprint &&
    clone.rollback.baselineGlobalAclFingerprint === clone.rollback.restoredGlobalAclFingerprint &&
    clone.forwardChecks.some(r=>r.name==='runtime-policy-omission-red'&&r.exitCode!==0) &&
    clone.forwardChecks.some(r=>r.name==='runtime-policy-restored-green'&&r.exitCode===0) &&
    clone.forwardChecks.some(r=>r.name==='future-function-defaults'&&r.exitCode===0) &&
    clone.forwardChecks.some(r=>r.name==='future-function-default-rollback'&&r.exitCode===0));
  const dbText = fs.readFileSync(resolveInside(root,`${dbRoot}/runtime/db4.stderr.log`),'utf8');
  check('four_real_db_suites_ten_tests_no_skip',db.verdict==='PASS'&&db.testExit===0&&db.suites.length===4&&
    /Test Suites:\s+4 passed, 4 total/.test(dbText)&&/Tests:\s+10 passed, 10 total/.test(dbText));
  check('real_redis_and_owned_keys_removed',redis.verdict==='PASS'&&redis.quotaExit===0&&redis.sessionExit===0&&redis.dbsizeAfter==='0');
  check('storage_anon_a_b_controls',storage.verdict==='PASS'&&storage.checks.length===9&&storage.checks.every(r=>r.verdict==='PASS')&&
    storage.applicationRowsMutated===0&&storage.existingObjectsMutated===0&&!storage.policyOrBucketConfigurationMutated&&!storage.secretPrinted);
  check('cloud_future_function_defaults_safe',validateFutureDefaults(readback));
  const acceptance = {schemaVersion:1,capturedAt:new Date().toISOString(),verdict:checks.every(c=>c.pass)?'PASS':'BLOCKED',checks,sourceDrift:drift};
  const cleanChecks = [
    {id:'executor_membership_rollback',pass:readback.executor_membership_restored===true&&readback.forbidden_probe_table_absent===true},
    {id:'clone_cleanup',pass:validateCleanup(load(root,`${cloneRoot}/cleanup.json`))},
    {id:'db4_cleanup',pass:validateCleanup(load(root,`${dbRoot}/cleanup.json`))},
    {id:'redis_cleanup',pass:validateRedisCleanup(load(root,`${redisRoot}/cleanup.json`))},
    {id:'storage_cleanup_readback',pass:storageCleanup.verdict==='PASS'&&storageCleanup.objects.length===2&&
      storageCleanup.authUsers.length===2&&[...storageCleanup.objects,...storageCleanup.authUsers].every(r=>r.removed&&r.readbackDenied)},
  ];
  const cleanup = {schemaVersion:1,capturedAt:new Date().toISOString(),verdict:cleanChecks.every(c=>c.pass)?'PASS':'FAIL',checks:cleanChecks};
  return {acceptance,cleanup};
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = validateClosure();
  const out = 'output-evidence/security/day136/cloud-closure-20261001-r1';
  writeJson(base,`${out}/acceptance-validation.json`,result.acceptance);
  writeJson(base,`${out}/cleanup-validation.json`,result.cleanup);
  console.log(JSON.stringify(result));
  process.exitCode = result.acceptance.verdict==='PASS'&&result.cleanup.verdict==='PASS'?0:1;
}
