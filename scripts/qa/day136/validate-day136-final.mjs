import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {validateClosure, validateFutureDefaults, validateEffectivePrivileges} from './validate-day136-closure.mjs';

export const finalRoot = 'output-evidence/security/day136/cloud-final-20261001-r2';
const root = path.resolve(import.meta.dirname, '../../..');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const load = (base, relative) => JSON.parse(fs.readFileSync(path.join(base, relative), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const validateHostCleanup = value => value?.verdict === 'PASS' &&
  same(value.ports,[55445,55439,56386]) && Array.isArray(value.listeners) && value.listeners.length === 0 &&
  Array.isArray(value.runOwnedPostgres) && value.runOwnedPostgres.length === 0 &&
  value.noProcessesStoppedByThisContinuation === true && Number.isFinite(Date.parse(value.capturedAt));
export const shaFile = (base, relative) => {
  const bytes = fs.readFileSync(path.join(base, relative));
  return {path:relative, bytes:bytes.length, sha256:digest(bytes)};
};

export function validateDelta(before, after, defaults, patch, capture, contract) {
  const unchangedKeys = Object.keys(before).filter(key => !['captured_at','future_function_defaults'].includes(key));
  const checks = [];
  const check = (id, pass) => checks.push({id, pass:Boolean(pass)});
  check('exact_authorized_target_owner_and_single_patch', contract.runId === 'cloud-final-20261001-r2' &&
    contract.projectRef === 'qeoowayxfqyhfcgnrfnv' && contract.owner === 'postgres' &&
    patch.runId === contract.runId && patch.projectRef === contract.projectRef && patch.executions === 1 &&
    patch.status === 'DAY136_FUTURE_FUNCTION_DEFAULT_PATCH_PASS' && patch.editorExact === true &&
    patch.sourceSha256 === contract.patch.sha256 && patch.existingDataMutation === false);
  check('current_functions_grants_roles_rls_storage_unchanged', unchangedKeys.every(key => same(before[key], after[key])));
  check('fresh_final_effective_privileges', validateEffectivePrivileges(after));
  check('cloud_future_function_defaults_safe', validateFutureDefaults(after) &&
    same(after.future_function_defaults,[{owner_name:'postgres',global_public_execute:false}]));
  check('independent_global_acl_owner_only', defaults.marker === 'DAY136_FUTURE_DEFAULT_PREFLIGHT' &&
    defaults.current_user === 'postgres' && defaults.status === 'SAFE_DEFAULT' &&
    defaults.application_rows_exported === 0 && defaults.cloud_mutations === 0 &&
    defaults.baseline?.length === 1 && defaults.baseline[0].owner_name === 'postgres' &&
    defaults.baseline[0].explicit_global_acl === true &&
    same(defaults.baseline[0].grants,[{grantee:'postgres',grantable:false,privilege:'EXECUTE'}]));
  const afterTime = Date.parse(after.captured_at);
  const patchTime = Date.parse(patch.completedAt);
  check('fresh_capture_bound_to_source_and_execution', after.marker === 'DAY136_FINAL_READBACK' &&
    after.current_user === 'postgres' && after.session_user === 'postgres' &&
    capture.runId === contract.runId && capture.projectRef === contract.projectRef && capture.editorExact === true &&
    capture.deviceCapturedAt === after.captured_at && capture.metadataDrift?.length === 0 &&
    Number.isFinite(afterTime) && Number.isFinite(patchTime) && afterTime >= patchTime - 30000 &&
    Date.parse(defaults.captured_at) >= afterTime);
  return checks;
}

export function validateFinal(base = root) {
  const previousRoot = 'output-evidence/security/day136/cloud-closure-20261001-r1';
  const contract = load(base, `${finalRoot}/contract.json`);
  const prior = validateClosure(base);
  const before = load(base, `${previousRoot}/final-readback-v2.json`);
  const after = load(base, `${finalRoot}/final-readback.json`);
  const defaults = load(base, `${finalRoot}/future-default-after.json`);
  const patch = load(base, `${finalRoot}/patch-execution.json`);
  const capture = load(base, `${finalRoot}/readback-execution.json`);
  const frozen = load(base, `${previousRoot}/evidence-manifest.json`);
  const mismatches = frozen.files.filter(row => !same(shaFile(base,row.path),row));
  const checks = prior.acceptance.checks.filter(row => row.id !== 'cloud_future_function_defaults_safe');
  checks.push(...validateDelta(before,after,defaults,patch,capture,contract));
  checks.push({id:'historical_246_artifacts_unchanged',pass:frozen.files.length === 246 && mismatches.length === 0});
  checks.push({id:'patch_and_rollback_still_pinned',pass:[contract.patch,contract.rollback].every(row => same(shaFile(base,row.path),row)) &&
    shaFile(base,`${finalRoot}/patch-source.sql`).sha256 === contract.patch.sha256});
  checks.push({id:'visible_result_and_sql_capture_identity',pass:
    fs.readFileSync(path.join(base,`${finalRoot}/patch-result-ax.txt`),'utf8').includes('row DAY136_FUTURE_FUNCTION_DEFAULT_PATCH_PASS') &&
    fs.readFileSync(path.join(base,`${finalRoot}/readback-ax.txt`),'utf8').includes(JSON.stringify(after)) &&
    fs.readFileSync(path.join(base,`${finalRoot}/future-default-after-ax.txt`),'utf8').includes(JSON.stringify(defaults)) &&
    capture.sourceSha256 === shaFile(base,'scripts/qa/day136/day136-final-readback.sql').sha256 &&
    capture.sourceSha256 === shaFile(base,`${finalRoot}/readback-source.sql`).sha256});
  const regression = load(base,`${previousRoot}/regression-result.json`);
  const coverage = load(base,`${previousRoot}/coverage-result.json`);
  checks.push({id:'unchanged_source_regression_build_lint_audit_coverage',pass:
    prior.acceptance.sourceDrift.length === 0 &&
    ['buildExit','lintExit','auditExit','testExit'].every(key => regression[key] === 0) && coverage.exitCode === 0});
  const tests = load(base,`${finalRoot}/validator-tests-r2/result.json`);
  checks.push({id:'final_validator_positive_negative_counterfactual',pass:tests.verdict === 'PASS' &&
    tests.originalSourceUnchanged === true && tests.green.exitCode === 0 && tests.red.exitCode === 1});
  const acceptance = {schemaVersion:1,runId:contract.runId,capturedAt:new Date().toISOString(),
    verdict:checks.every(row => row.pass) ? 'PASS' : 'BLOCKED',checks,sourceDrift:prior.acceptance.sourceDrift,
    historicalArtifactDrift:mismatches.map(row => row.path),cloudDeltaExecuted:true};
  const cleanupChecks = [...prior.cleanup.checks,
    {id:'post_delta_membership_and_objects_restored',pass:after.executor_membership_restored === true &&
      after.forbidden_probe_table_absent === true && same(after.memberships,before.memberships)},
    {id:'no_run_owned_runtime_or_ports',pass:validateHostCleanup(load(base,`${finalRoot}/live-host-cleanup.json`))},
  ];
  const cleanup = {schemaVersion:1,runId:contract.runId,capturedAt:new Date().toISOString(),
    verdict:cleanupChecks.every(row => row.pass) ? 'PASS' : 'FAIL',checks:cleanupChecks};
  return {acceptance,cleanup};
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = validateFinal();
  for (const key of ['acceptance','cleanup']) fs.writeFileSync(path.join(root,finalRoot,`${key}-validation.json`),JSON.stringify(result[key],null,2)+'\n');
  console.log(JSON.stringify(result));
  process.exitCode = result.acceptance.verdict === 'PASS' && result.cleanup.verdict === 'PASS' ? 0 : 1;
}
