import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2] ?? 'run-20260921-121500-r3';
const out = path.join(root, 'output-evidence/security/day-130', runId);
const inventoryPath = path.join(out, 'surface-inventory.json');
const inventory = JSON.parse(fs.readFileSync(inventoryPath, 'utf8'));

const routeCases = [];
for (const route of inventory.routes) {
  const base = [];
  if (route.authClass === 'public') {
    base.push(
      ['anonymous', 'public_shape_allowed'],
      ['userA', 'public_or_authenticated_shape_allowed'],
    );
  } else if (route.authClass === 'public_optional_bearer') {
    base.push(
      ['anonymous', 'public_projection_allowed'],
      ['userA', 'authorized_projection_allowed'],
      ['anonymous-invalid-bearer', 'invalid_credential_rejected'],
    );
  } else if (route.authClass === 'refresh_token_credential') {
    base.push(
      ['userA', 'valid_refresh_credential_allowed'],
      ['anonymous', 'missing_refresh_credential_rejected'],
      ['userA-replay', 'replayed_or_revoked_refresh_rejected'],
    );
  } else {
    base.push(
      ['userA', 'allowed_only_if_role_owner_and_resource_state_match'],
      ['anonymous', 'missing_access_credential_rejected'],
      ['userB', 'no_cross_account_read_write_or_side_effect'],
    );
    if (route.feature === 'adoption') {
      base.push(
        ['shelterA', 'allowed_only_if_approved_shelter_contract_matches'],
        ['shelterB', 'no_cross_shelter_read_write_or_side_effect'],
      );
    }
  }
  for (const [role, expected] of base) {
    routeCases.push({
      caseId: `API-${route.id.slice(3)}-${String(routeCases.filter(item => item.surfaceId === route.id).length + 1).padStart(2, '0')}`,
      family: 'http_route_contract',
      surfaceId: route.id,
      method: route.method,
      path: route.path,
      role,
      state: 'contract_default_or_named_negative',
      expected,
      oracle: 'http_status_and_response_shape_plus_db_outbox_storage_side_effect_readback_when_applicable',
      target: 'approved_disposable_api_only',
      validationDay: inventory.controlMatrix.routes.find(item => item.surfaceId === route.id)?.validationDay,
    });
  }
}

const modelRoles = ['anonymous', 'userA', 'userB', 'worker'];
const modelCases = inventory.prisma.models.flatMap(model => modelRoles.map((role, index) => ({
  caseId: `DB-${model.id.slice(3)}-${String(index + 1).padStart(2, '0')}`,
  family: 'persistence_isolation',
  surfaceId: model.id,
  model: model.model,
  role,
  state: 'effective_grants_and_row_isolation',
  expected: role === 'userB' ? 'no_cross_account_rows_or_mutations' : role === 'anonymous' ? 'no_direct_private_access' : 'least_privilege_contract_applies',
  oracle: 'direct_role_or_api_probe_plus_row_grant_rls_readback',
  target: 'approved_disposable_postgres_only',
  validationDay: 'D136-D137',
})));

const bucketRoles = ['anonymous', 'userA', 'userB', 'worker'];
const bucketCases = inventory.config.bucketKeys.flatMap((bucket, bucketIndex) => bucketRoles.map((role, roleIndex) => ({
  caseId: `STO-${String(bucketIndex + 1).padStart(2, '0')}-${String(roleIndex + 1).padStart(2, '0')}`,
  family: 'storage_policy',
  surfaceId: bucket,
  role,
  state: 'list_read_write_complete_and_url_lifecycle_as_applicable',
  expected: role === 'userB' ? 'no_cross_account_object_bytes_or_mutation' : 'purpose_visibility_and_owner_policy_applies',
  oracle: 'storage_list_read_write_complete_status_plus_object_byte_hash',
  target: 'approved_disposable_storage_only',
  validationDay: 'D132/D136/D138',
})));

const jobRoles = ['worker', 'userA', 'worker-replay'];
const jobCases = inventory.jobs.flatMap((job, jobIndex) => jobRoles.map((role, roleIndex) => ({
  caseId: `JOB-${String(jobIndex + 1).padStart(2, '0')}-${String(roleIndex + 1).padStart(2, '0')}`,
  family: 'worker_trigger',
  surfaceId: job.id,
  role,
  state: role.endsWith('replay') ? 'replay' : 'single_dispatch',
  expected: role === 'userA' ? 'ordinary_user_cannot_gain_worker_privilege' : 'bounded_idempotent_worker_contract',
  oracle: 'job_state_outbox_recipient_and_duplicate_side_effect_readback',
  target: 'approved_disposable_api_database_redis_only',
  validationDay: 'D133/D135-D137',
})));

const mobileStates = ['accountA_logout_accountB', 'restart_process_death', 'backup_restore', 'storage_failure'];
const mobileCases = inventory.controlMatrix.mobileStorage.flatMap((surface, surfaceIndex) => mobileStates.map((state, stateIndex) => ({
  caseId: `MOB-${String(surfaceIndex + 1).padStart(2, '0')}-${String(stateIndex + 1).padStart(2, '0')}`,
  family: 'mobile_local_data',
  surfaceId: surface.surfaceId,
  role: state === 'accountA_logout_accountB' ? 'userA_to_userB' : 'userA',
  state,
  expected: 'no_unauthorized_or_stale_private_data_and_documented_retention_behavior',
  oracle: 'device_files_key_namespace_ui_state_backup_and_purge_readback',
  target: 'approved_test_device_or_emulator_only',
  validationDay: 'D139-D141',
})));

const integrationStates = ['valid', 'failure_or_timeout', 'invalid_or_untrusted_input'];
const integrationCases = inventory.integrations.flatMap((surface, surfaceIndex) => integrationStates.map((state, stateIndex) => ({
  caseId: `EXT-${String(surfaceIndex + 1).padStart(2, '0')}-${String(stateIndex + 1).padStart(2, '0')}`,
  family: 'external_integration',
  surfaceId: surface.id,
  role: 'system_or_userA',
  state,
  expected: 'bounded_call_or_intent_safe_failure_and_no_secret_in_evidence',
  oracle: 'request_or_intent_observation_plus_error_recovery_and_side_effect_readback',
  target: 'approved_fixture_or_local_stub_unless_external_access_is_explicitly_allowed',
  validationDay: inventory.controlMatrix.integrations.find(item => item.surfaceId === surface.id)?.validationDay,
})));

const cases = [...routeCases, ...modelCases, ...bucketCases, ...jobCases, ...mobileCases, ...integrationCases];
const counts = cases.reduce((acc, item) => {
  acc[item.family] = (acc[item.family] ?? 0) + 1;
  return acc;
}, {});
const manifest = {
  schemaVersion: '1.0',
  runId,
  generatedAt: new Date().toISOString(),
  status: 'CONTRACT_ONLY_NOT_EXECUTED',
  sourceInventory: path.relative(root, inventoryPath).replaceAll('\\', '/'),
  roles: ['anonymous', 'userA', 'userB', 'shelterA', 'shelterB', 'worker'],
  executionRule: 'Every case requires exact approved target, final source/build fingerprint, isolated fixture, expected and actual result, independent side-effect oracle, evidence hash and cleanup verdict.',
  safetyEnvelope: { requestsPerValidationGroupMax: 500, concurrencyMax: 10, durationMinutesMax: 10, aggregateUploadMiBMax: 25, createdRowsMax: 200, paidProviderSpendMax: 0 },
  counts: { ...counts, total: cases.length },
  cases,
};

fs.writeFileSync(path.join(out, 'day130-case-manifest-v1.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
const controlRows = [
  ...inventory.controlMatrix.routes,
  ...inventory.controlMatrix.models,
  ...inventory.controlMatrix.jobs,
  ...inventory.controlMatrix.integrations,
  ...inventory.controlMatrix.mobileStorage,
];
fs.writeFileSync(path.join(out, 'surface-control-matrix.json'), `${JSON.stringify({ runId, rows: controlRows, count: controlRows.length }, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ runId, counts: manifest.counts, controlRows: controlRows.length }, null, 2));

