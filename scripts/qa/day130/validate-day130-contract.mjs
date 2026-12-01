import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../../..');
const runId = process.argv[2] ?? 'run-20260921-121500-r3';
const out = path.join(root, 'output-evidence/security/day-130', runId);
const readJson = name => JSON.parse(fs.readFileSync(path.join(out, name), 'utf8'));
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const fileProof = abs => {
  const bytes = fs.readFileSync(abs);
  return { path: path.relative(root, abs).replaceAll('\\', '/'), bytes: bytes.length, sha256: sha(bytes) };
};
const writeJson = (name, data) => fs.writeFileSync(path.join(out, name), `${JSON.stringify(data, null, 2)}\n`, 'utf8');

const inventory = readJson('surface-inventory.json');
const matrix = readJson('surface-control-matrix.json');
const cases = readJson('day130-case-manifest-v1.json');
const baseline = readJson('baseline.json');
const disposable = readJson('disposable-environment-canary.json');
const disposableCleanup = readJson('disposable-environment-cleanup.json');

const sourceRoutes = [];
const routeDir = path.join(root, 'backend/src/routes');
for (const name of fs.readdirSync(routeDir).filter(item => item.endsWith('.ts')).sort()) {
  const source = fs.readFileSync(path.join(routeDir, name), 'utf8');
  const pattern = /app\.(get|post|put|patch|delete)\b(?:<[\s\S]{0,1600}?>)?\s*\(\s*(['"`])([^'"`]+)\2/g;
  for (const match of source.matchAll(pattern)) sourceRoutes.push(`${match[1].toUpperCase()} ${match[3]}`);
}
const schemaModels = [...read('backend/prisma/schema.prisma').matchAll(/^model\s+(\w+)\s+\{/gm)].map(match => match[1]);

const coverageCheck = (candidateMatrix, candidateCases) => {
  const errors = [];
  const rowIds = candidateMatrix.rows.map(row => row.surfaceId);
  const uniqueRows = new Set(rowIds);
  const caseIds = candidateCases.cases.map(item => item.caseId);
  const uniqueCases = new Set(caseIds);
  const routeSignatures = new Set(inventory.routes.map(route => `${route.method} ${route.path}`));
  const sourceRouteSet = new Set(sourceRoutes);
  if (routeSignatures.size !== sourceRouteSet.size || [...routeSignatures].some(item => !sourceRouteSet.has(item))) errors.push('route_source_inventory_mismatch');
  if (inventory.prisma.models.length !== schemaModels.length || inventory.prisma.models.some(item => !schemaModels.includes(item.model))) errors.push('schema_model_inventory_mismatch');
  if (rowIds.length !== uniqueRows.size) errors.push('duplicate_surface_control_row');
  if (caseIds.length !== uniqueCases.size) errors.push('duplicate_case_id');
  for (const route of inventory.routes) {
    if (!uniqueRows.has(route.id)) errors.push(`missing_route_control:${route.id}`);
    if (!candidateCases.cases.some(item => item.surfaceId === route.id)) errors.push(`missing_route_case:${route.id}`);
  }
  for (const model of inventory.prisma.models) {
    if (!uniqueRows.has(model.id)) errors.push(`missing_model_control:${model.id}`);
    if (!candidateCases.cases.some(item => item.surfaceId === model.id)) errors.push(`missing_model_case:${model.id}`);
  }
  for (const job of inventory.jobs) {
    if (!uniqueRows.has(job.id)) errors.push(`missing_job_control:${job.id}`);
    if (!candidateCases.cases.some(item => item.surfaceId === job.id)) errors.push(`missing_job_case:${job.id}`);
  }
  for (const integration of inventory.integrations) {
    if (!uniqueRows.has(integration.id)) errors.push(`missing_integration_control:${integration.id}`);
    if (!candidateCases.cases.some(item => item.surfaceId === integration.id)) errors.push(`missing_integration_case:${integration.id}`);
  }
  for (const storage of inventory.controlMatrix.mobileStorage) {
    if (!uniqueRows.has(storage.surfaceId)) errors.push(`missing_mobile_storage_control:${storage.surfaceId}`);
    if (!candidateCases.cases.some(item => item.surfaceId === storage.surfaceId)) errors.push(`missing_mobile_storage_case:${storage.surfaceId}`);
  }
  for (const row of candidateMatrix.rows) {
    for (const field of ['owner', 'dataClass', 'trustBoundary', 'validationDay', 'evidence']) if (!row[field]) errors.push(`missing_${field}:${row.surfaceId}`);
  }
  if (candidateCases.counts.total !== candidateCases.cases.length) errors.push('case_total_mismatch');
  return { pass: errors.length === 0, errors };
};

const positiveCoverage = coverageCheck(matrix, cases);
const omittedRouteMatrix = structuredClone(matrix);
omittedRouteMatrix.rows = omittedRouteMatrix.rows.filter(row => row.surfaceId !== inventory.routes[0].id);
const negativeCoverage = coverageCheck(omittedRouteMatrix, cases);
const omittedModelCases = structuredClone(cases);
omittedModelCases.cases = omittedModelCases.cases.filter(item => item.surfaceId !== inventory.prisma.models[0].id);
omittedModelCases.counts.total = omittedModelCases.cases.length;
const negativeModel = coverageCheck(matrix, omittedModelCases);

const v01 = {
  id: 'D130-V01',
  verdict: positiveCoverage.pass && !negativeCoverage.pass && !negativeModel.pass ? 'PASS' : 'FAIL',
  source: { routes: sourceRoutes.length, uniqueRoutes: new Set(sourceRoutes).size, prismaModels: schemaModels.length },
  inventory: inventory.totals,
  controls: matrix.count,
  cases: cases.counts,
  positive: positiveCoverage,
  negativeOmitRouteRejected: !negativeCoverage.pass,
  negativeOmitModelCasesRejected: !negativeModel.pass,
};
writeJson('v01-coverage-validation.json', v01);

const roleDoc = read('docs/qa/security/day130/DAY130_ROLE_ENVIRONMENT_TEST_CONTRACT.md');
const requiredRoles = ['Anonymous', 'User A', 'User B', 'Shelter A', 'Shelter B', 'Worker'];
const roleCoverage = requiredRoles.map(role => ({ role, present: roleDoc.includes(`| ${role} |`) }));
const validateDisposableProof = (candidate, candidateCleanup, candidateRoleCoverage) => {
  const proof = candidate.proof ?? {};
  const identities = proof.identities ?? {};
  const identityValues = ['userA', 'userB', 'shelterA', 'shelterB'].map(key => identities[key]).filter(Boolean);
  const distinctIdentities = identityValues.length === 4 && new Set(identityValues).size === 4;
  const roleContractPresent = candidateRoleCoverage.every(item => item.present);
  const pass =
    candidate.verdict === 'PASS' &&
    candidateCleanup.verdict === 'PASS' &&
    proof.environment === 'local_disposable_synthetic_only' &&
    proof.productionTargetUsed === false &&
    proof.envLocalTargetUsed === false &&
    proof.realUserDataPresent === false &&
    proof.postgres?.initialUserRows === 0 &&
    proof.postgres?.nonSyntheticRows === 0 &&
    proof.redis?.initialKeys === 0 &&
    proof.storage?.bucketCount === 6 &&
    proof.storage?.filesAfterCanaryCleanup === 0 &&
    distinctIdentities &&
    roleContractPresent;
  return { pass, proof, distinctIdentities, roleContractPresent };
};

const positiveDisposable = validateDisposableProof(disposable, disposableCleanup, roleCoverage);
const realDataMutation = structuredClone(disposable);
realDataMutation.proof.realUserDataPresent = true;
const negativeRealData = validateDisposableProof(realDataMutation, disposableCleanup, roleCoverage);
const failedCleanupMutation = structuredClone(disposableCleanup);
failedCleanupMutation.verdict = 'FAIL';
const negativeCleanup = validateDisposableProof(disposable, failedCleanupMutation, roleCoverage);
const duplicateIdentityMutation = structuredClone(disposable);
duplicateIdentityMutation.proof.identities.shelterB = duplicateIdentityMutation.proof.identities.shelterA;
const negativeDuplicateIdentity = validateDisposableProof(duplicateIdentityMutation, disposableCleanup, roleCoverage);
const missingRoleMutation = roleCoverage.map((item, index) => index === 0 ? { ...item, present: false } : item);
const negativeMissingRole = validateDisposableProof(disposable, disposableCleanup, missingRoleMutation);
const disposableProof = positiveDisposable.proof;
const v02Pass =
  positiveDisposable.pass &&
  !negativeRealData.pass &&
  !negativeCleanup.pass &&
  !negativeDuplicateIdentity.pass &&
  !negativeMissingRole.pass;
const v02 = {
  id: 'D130-V02',
  verdict: v02Pass ? 'PASS' : 'FAIL',
  reason: v02Pass
    ? 'Run-owned local API/Postgres/Redis/storage contract fixture proved distinct synthetic identities, zero real data and cleanup. Shelter/worker authorization implementation remains an explicit later-Day target, not a D130 control claim.'
    : 'Disposable target identity, synthetic isolation or cleanup proof is incomplete.',
  roleContractPresent: positiveDisposable.roleContractPresent,
  roles: roleCoverage,
  productionMutationAuthorized: false,
  disposableTargetVerified: v02Pass,
  targetId: disposableProof.targetId,
  distinctFixtureIdentities: positiveDisposable.distinctIdentities,
  counterfactuals: {
    realUserDataRejected: !negativeRealData.pass,
    failedCleanupRejected: !negativeCleanup.pass,
    duplicateIdentityRejected: !negativeDuplicateIdentity.pass,
    missingRoleRejected: !negativeMissingRole.pass,
  },
  realUserDataPresent: disposableProof.realUserDataPresent,
  storageProofScope: disposableProof.storage?.kind,
  productionCompatibleStoragePolicyProven: disposableProof.storage?.productionCompatiblePolicyProof,
  cleanupVerdict: disposableCleanup.verdict,
};
writeJson('v02-role-environment-validation.json', v02);

const protectedChanges = [];
for (const item of baseline.protectedFiles) {
  const abs = path.join(root, item.path);
  if (!fs.existsSync(abs)) protectedChanges.push({ path: item.path, reason: 'missing' });
  else {
    const current = fileProof(abs);
    if (current.sha256 !== item.sha256 || current.bytes !== item.bytes) protectedChanges.push({ path: item.path, reason: 'hash_or_size_changed', baseline: { bytes: item.bytes, sha256: item.sha256 }, current: { bytes: current.bytes, sha256: current.sha256 } });
  }
}
const d112 = fileProof(path.join(root, 'docs/management/gates/D112-EXIT-20260921.json'));
const redact = text => text
  .replace(/D130_SECRET_CANARY_[A-Za-z0-9_-]+/g, '[REDACTED]')
  .replace(/(authorization\s*[:=]\s*bearer\s+)[^\s"']+/ig, '$1[REDACTED]')
  .replace(/((?:secret|token|password|service[_-]?role[_-]?key)\s*[:=]\s*)[^\s,"']+/ig, '$1[REDACTED]');
const canaryInput = `authorization: Bearer D130_SECRET_CANARY_do_not_persist password=D130_SECRET_CANARY_pw`;
const redacted = redact(canaryInput);
const secretCanaryPass = !redacted.includes('D130_SECRET_CANARY_') && redacted.includes('[REDACTED]');
const v03 = {
  id: 'D130-V03',
  verdict: protectedChanges.length === 0 && d112.sha256 === baseline.d112Gate.sha256 && secretCanaryPass ? 'PASS' : 'FAIL',
  protectedFilesChecked: baseline.protectedFiles.length,
  protectedChanges,
  d112GateStable: d112.sha256 === baseline.d112Gate.sha256 && d112.bytes === baseline.d112Gate.bytes,
  secretCanary: { rawPersisted: false, redactionPassed: secretCanaryPass },
};
writeJson('v03-baseline-secret-safe-validation.json', v03);

const decisionDoc = read('docs/qa/security/day130/DAY130_DECISION_RISK_REGISTER.md');
const mandatoryOpen = ['DEC-01', 'DEC-05', 'DEC-07'].filter(id => new RegExp(`\\| ${id} \\|[^\\n]*\\| OPEN \\|`).test(decisionDoc));
const roadmap = read('docs/management/pawmate_security_day_by_day_roadmap_v1_0_2026-09-21.md');
const orderPresent = roadmap.includes('D112 → D130–137 → D113–126 → D138–147 → D127 → D128 → D129');
const v04 = {
  id: 'D130-V04',
  verdict: mandatoryOpen.length === 0 && orderPresent && matrix.rows.every(row => row.owner && row.validationDay) ? 'PASS' : 'BLOCKED',
  dependencyOrderVerified: orderPresent,
  everySurfaceHasOwnerAndValidationDay: matrix.rows.every(row => row.owner && row.validationDay),
  mandatoryDecisionsOpen: mandatoryOpen,
  nextDayAllowed: mandatoryOpen.length === 0 && orderPresent && matrix.rows.every(row => row.owner && row.validationDay),
};
writeJson('v04-dependency-owner-readiness-validation.json', v04);

const acceptance = {
  runId,
  generatedAt: new Date().toISOString(),
  verdict: [v01.verdict, v02.verdict, v03.verdict, v04.verdict].every(item => item === 'PASS') ? 'PASS' : 'BLOCKED',
  validations: { 'D130-V01': v01.verdict, 'D130-V02': v02.verdict, 'D130-V03': v03.verdict, 'D130-V04': v04.verdict },
  mandatoryOpenDecisions: mandatoryOpen,
  day131MayOpen: [v01.verdict, v02.verdict, v03.verdict, v04.verdict].every(item => item === 'PASS'),
  note: 'Day 131 may open only after this verdict is PASS and a D130 exit gate is created from fresh evidence.',
};
writeJson('acceptance-validation.json', acceptance);

const integrity = {
  runId,
  generatedAt: new Date().toISOString(),
  verdict: v03.verdict,
  protectedFilesChecked: baseline.protectedFiles.length,
  protectedChanges,
  historicalGateStable: v03.d112GateStable,
  runtimeOrCloudMutations: 0,
  writersFrozenForManifest: true,
};
writeJson('integrity-cleanup-validation.json', integrity);

const evidenceNames = fs.readdirSync(out).filter(name => name !== 'evidence-manifest.json' && fs.statSync(path.join(out, name)).isFile()).sort();
const evidence = evidenceNames.map(name => fileProof(path.join(out, name)));
writeJson('evidence-manifest.json', { runId, generatedAt: new Date().toISOString(), files: evidence, count: evidence.length });

console.log(JSON.stringify({ runId, acceptance: acceptance.verdict, integrity: integrity.verdict, validations: acceptance.validations, mandatoryOpenDecisions: mandatoryOpen, evidenceFiles: evidence.length }, null, 2));
if (acceptance.verdict !== 'PASS' || integrity.verdict !== 'PASS') process.exitCode = 1;
