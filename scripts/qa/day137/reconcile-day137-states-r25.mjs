import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { validateCombined } from './close-day137-local-states-r22.mjs';
import { STATE_IDS, validateCase } from './day137-local-state-oracle-r22.mjs';

// Offline reconciliation only: not full Day137 acceptance; no next Day opened.
const root = path.resolve(import.meta.dirname, '../../..');
const folder = 'output-evidence/security/day137/d137-state-reconciliation-20261006-r25';
const catalogPath = 'output-evidence/security/day137/d137-contract-20261005-r22/acceptance-contract.json';
const gatePath = 'docs/management/gates/D137-SECURITY-PROGRESS-20261006-R24C.json';
const sourcePath = 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json';
const nativePaths = ['d137-local-states-20261005-r22', 'd137-local-states-20261005-r22b']
  .map(run => `output-evidence/security/day137/${run}/state-results.json`);
const closurePath = 'output-evidence/security/day137/d137-local-state-controls-20261005-r22/acceptance-validation.json';
const scope = { localOnly: true, fullDay137Acceptance: false, nextDayOpened: false,
  canonicalPromotion: false, newRuntimeCalls: 0, newCloudCalls: 0 };
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const sha = b => createHash('sha256').update(b).digest('hex');
const cited = new Map();
function ref(p) {
  assert.equal(typeof p, 'string');
  assert(!path.isAbsolute(p) && !p.split(/[\\/]/).includes('..'), 'UNSAFE_REFERENCE');
  const b = fs.readFileSync(path.join(root, p));
  return { path: p.replaceAll('\\', '/'), bytes: b.length, sha256: sha(b) };
}
function cite(p, kind = 'raw_evidence') {
  const actual = ref(p); cited.set(actual.path, actual); return { ...actual, kind };
}
function verify(r) {
  assert.equal(r.bytes, ref(r.path).bytes, 'SIZE_DRIFT:' + r.path);
  assert.equal(r.sha256, ref(r.path).sha256, 'HASH_DRIFT:' + r.path);
}
function nestedRefs(v, found = []) {
  if (v && typeof v === 'object') {
    if (typeof v.path === 'string' && typeof v.bytes === 'number' && typeof v.sha256 === 'string') found.push(v);
    for (const child of Object.values(v)) nestedRefs(child, found);
  }
  return found;
}
function write(name, value) {
  const target = path.join(root, folder, name);
  fs.writeFileSync(target, typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}
const toolSummary = [
  { call: 1, action: 'Read testing-qe, task-contract-guard, context-recall-guard; narrow memory query', result: 'exit 0' },
  { call: 2, action: 'Create task contract with apply_patch', result: 'file written; diagnostic callback failed because Biome unavailable; no retry' },
  { call: 3, action: 'Read contract, relevant evidence map, skill references and context guard', result: 'exit 0; NO_LOG_FOUND for exact delegated task; explicit raw anchors used' },
  { call: 4, action: 'Read complete QE references and scoped native oracle/closure source', result: 'exit 0' },
  { call: 5, action: 'Read R24C gate, R19 queue, R22 preparation/catalog source', result: 'exit 0' },
  { call: 6, action: 'Inspect catalog and native result packet structures', result: 'exit 0; oversized catalog preview truncated; not used as sole source' },
  { call: 7, action: 'Narrow obligation projections and native packet identifiers', result: 'exit 0; complete identifiers subsequently re-read in call 8' },
  { call: 8, action: 'Read all 59 identifiers, unique plan directories and six pending proposal oracles', result: 'exit 0' },
  { call: 9, action: 'Message coordinator with scoped findings', result: 'delivered' },
  { call: 10, action: 'Inspect exact raw result packet shapes and validator transport', result: 'exit 0' },
  { call: 11, action: 'Add new R25 reconciliation helper and summary guard contract only', result: 'apply_patch artifacts checked by subsequent Node parse/execution' },
  { call: 12, action: 'Build and deterministically validate R25 reconciliation', result: 'current helper invocation; terminal exit must be retained by coordinator' }
];

function nativeValidation(gate) {
  const source = read(sourcePath);
  assert.equal(source.sourceFingerprint, gate.source_fingerprint);
  source.files.forEach(verify); // Exact frozen manifest targets, hash-only.
  const packets = nativePaths.map(read);
  const result = validateCombined(packets, source.sourceFingerprint);
  const closure = read(closurePath);
  closure.packets.forEach(verify);
  assert.equal(closure.verdict, 'PASS_NINE_SCOPED_NATIVE_STATE_JOURNEYS');
  assert.equal(closure.all59StateObligationsAccepted, false);
  assert.equal(closure.firstRunnerExit, 1);
  assert.equal(closure.continuationRunnerExit, 0);
  assert.equal(closure.wholeFirstRunnerPass, false);
  const byId = new Map(packets.flatMap(p => p.cases.map(c => [c.id, { packet: p, case: c }])));
  assert.equal(byId.size, 9);
  const mutations = [
    ['QUOTA:below_threshold', c => c.native.account.value = 59],
    ['QUOTA:threshold_plus_one', c => c.actions[0].status = 200],
    ['QUOTA:account_isolation', c => c.native.other.value = 59],
    ['QUOTA:spoofed_forwarded_ip', c => c.actions[0].status = 200],
    ['QUOTA:idempotent_no_double_charge', c => c.native.rows.messages = 2],
    ['QUOTA:store_unavailable', c => c.native.independentRedisAlive = false],
    ['ADOPTION_CHAT:membership_revoked', c => c.native.providerReadAttempts = 1],
    ['AUTH:refresh_reuse', c => c.native.activeSessionCount = 1],
    ['NOTIFICATION_VET_WEB:readiness_unavailable', c => c.native.defaultChecks = false]
  ];
  for (const [id, mutate] of mutations) {
    const bad = structuredClone(byId.get(id).case); mutate(bad);
    assert.throws(() => validateCase(bad), 'NATIVE_ORACLE_MUTATION_NOT_REJECTED:' + id);
  }
  return { byId, result, sourceFilesVerified: source.files.length, negativeNativeControls: mutations.length };
}

function collect(catalog, native, gate) {
  const cache = new Map();
  const rawPacket = p => {
    if (!cache.has(p)) cache.set(p, read(p));
    return cache.get(p);
  };
  const providerPath = 'output-evidence/security/day137/d137-final-provider-20261006-r24/state-results.json';
  const provider = read(providerPath);
  return catalog.stateObligations.map(row => {
    const nativeRow = native.byId.get(row.id);
    const raw = [], owners = [], observations = [];
    const add = (p, kind) => raw.push(cite(p, kind));
    for (const binding of row.recipes) {
      verify(binding.plan); verify(binding.oracle);
      owners.push(binding.caseId);
      add(binding.plan.path, 'recipe_plan_not_acceptance');
      add(binding.oracle.path, 'existing_oracle_source_not_execution');
      const plan = rawPacket(binding.plan.path), planned = (plan.cases ?? plan).filter(c => c.id === binding.caseId);
      assert.equal(planned.length, 1, 'CASE_NOT_UNIQUE_IN_PLAN:' + binding.caseId);
      const resultPath = binding.plan.path.replace(/plan\.json$/, 'cross-role-results.json');
      const packet = rawPacket(resultPath);
      const matches = packet.cases.filter(c => c.id === binding.caseId);
      assert(matches.length <= 1, 'DUPLICATE_OBSERVATION:' + binding.caseId);
      add(resultPath, 'raw_observed_local_results');
      if (!matches.length) {
        observations.push({ case_id: binding.caseId, status: 'NOT_OBSERVED_IN_REFERENCED_PACKET', packet: resultPath });
        continue;
      }
      const actual = matches[0];
      observations.push({ case_id: binding.caseId, status: actual.verdict, packet: resultPath,
        aggregate_packet_verdict: packet.verdict, source_fingerprint: packet.sourceFingerprint,
        final_source_match: packet.sourceFingerprint === gate.source_fingerprint,
        expected_http_status: actual.expected ?? planned[0].expectedStatus ?? null,
        observed_http_status: actual.actual?.status ?? null });
      for (const r of nestedRefs(actual)) { verify(r); add(r.path, 'native_case_reference'); }
    }
    if (nativeRow) {
      owners.push(nativeRow.case.id);
      verify(nativeRow.case.checkpointRef);
      add(nativeRow.case.checkpointRef.path, 'validated_native_state_checkpoint');
      add(nativePaths.find(p => p.includes('/' + nativeRow.packet.runId + '/')), 'native_state_packet');
      add(closurePath, 'preserved_partial_runner_closure');
    }
    if (row.proposedRecipe) add(catalogPath, 'unexecuted_or_scoped_proposal_contract');
    const candidateProvider = row.id === 'AUTH:provider_verified'
      ? provider.cases.filter(c => /^D137-C011-.*-baseline$/.test(c.id) && c.verdict === 'PASS') : [];
    for (const candidate of candidateProvider) {
      verify(candidate.checkpointRef);
      add(candidate.checkpointRef.path, 'provider_baseline_candidate_not_state_acceptance');
    }
    if (candidateProvider.length) add(providerPath, 'incomplete_historical_provider_packet');
    const uniqueOwners = [...new Set(owners)];
    const preferred = uniqueOwners.find(id => /owner_adopter/.test(id)) ?? uniqueOwners.find(id => !/anonymous/.test(id));
    const unmet = nativeRow ? [
      'FULL_59_STATE_FIELD_EFFECT_PRIVACY_RECONCILIATION_AND_INDEPENDENT_ACCEPTANCE_REVIEW_NOT_COMPLETED',
      'NO_CANONICAL_STATE_PROMOTION_AUTHORIZED_IN_THIS_LOCAL_TASK'
    ] : row.proposedRecipe ? [...row.proposedRecipe.proofRequirements,
      ...(candidateProvider.length ? ['R24 baseline candidates do not prove the required verify-replay journey or complete state packet.'] : [])]
      : ['Explicit native fixture predicate, allowed state-specific effect and privacy-field acceptance mapping not recorded in consolidated catalog.',
        row.requiredOracle, 'All applicable owning cases require final-source validity/delta review and independent state acceptance; recipe names and PASS labels alone are insufficient.'];
    if (observations.some(o => o.final_source_match === false)) unmet.push('HISTORICAL_SOURCE_FINGERPRINT_DIFFERS_REQUIRES_SCOPED_DELTA_VALIDITY_NOT_BLANKET_REUSE');
    if (observations.some(o => o.status !== 'PASS')) unmet.push('PRESERVE_AND_RESOLVE_NOT_OBSERVED_OR_NON_PASS_CASES_WITHOUT_RELABELLING_HISTORY');
    const blockedExternal = !!row.proposedRecipe && !nativeRow;
    return { obligation_id: row.id, family: row.family, state: row.state,
      owning_case: preferred ?? row.id, owning_case_ids: uniqueOwners,
      owning_case_kind: nativeRow ? 'native_state_case' : row.recipes.length ? 'existing_recipe_case' : 'proposed_state_case_not_executed',
      actual_status: nativeRow ? 'SCOPED_NATIVE_PASS_REVALIDATED_NOT_FULL_ACCEPTANCE'
        : row.recipes.length ? 'LOCAL_CASE_EVIDENCE_BOUND_NOT_STATE_ACCEPTED'
          : candidateProvider.length ? 'PARTIAL_PROVIDER_BASELINE_EVIDENCE_NOT_STATE_ACCEPTED' : 'PROPOSAL_NOT_EXECUTED',
      canonical_acceptance_status: row.acceptanceStatus,
      catalog_status: row.status, catalog_recipe_count: row.recipes.length,
      raw_evidence: [...new Map(raw.map(r => [r.path, r])).values()],
      raw_case_observations: observations,
      candidate_baseline_cases: candidateProvider.map(c => c.id),
      required_oracle: row.requiredOracle,
      exact_proposed_expected_oracle: row.proposedRecipe?.expected ?? null,
      unmet_oracle: unmet,
      cheapest_safe_next_execution: {
        mode: blockedExternal ? 'BLOCKED_NEW_EXTERNAL_AUTHORITY_REQUIRED' : nativeRow ? 'OFFLINE_EXISTING_NATIVE_ORACLE_RECHECK' : 'OFFLINE_RAW_PREDICATE_AND_ALLOWED_DELTA_RECONCILIATION_FIRST',
        runnable_command: `node scripts/qa/day137/reconcile-day137-states-r25.mjs --verify --id ${row.id}`,
        closes_now: nativeRow ? 'Scoped existing native proof integrity and semantic-oracle validation only.' : 'Raw evidence integrity and traceability only; does not manufacture state acceptance.',
        further_execution_required: blockedExternal,
        external_reason: blockedExternal ? 'Frozen proposal requires real provider/storage boundary; R24 envelope is closed and allows no new requests. No local stand-in can close it.' : null,
        next_action: blockedExternal ? 'Prepare a new exact provider/private-purpose contract and independent oracle; coordinator must obtain fresh authority before traffic.'
          : nativeRow ? 'Reuse validated nine native journeys as scoped evidence; keep whole Day blocked.'
            : 'Review cited raw native SQL/response fields against the state-specific predicate and effects; freeze missing exact mappings before any fresh local rerun.'
      }, ...scope };
  });
}

function validateReport(report, catalog) {
  for (const key of ['claims', 'citations', 'assumptions', 'tool_summary', 'blockers', 'obligations']) assert(Array.isArray(report[key]), 'ARRAY_REQUIRED:' + key);
  assert(report.validation && typeof report.validation === 'object');
  assert.equal(report.obligations.length, 59);
  assert.equal(new Set(report.obligations.map(r => r.obligation_id)).size, 59);
  assert.deepEqual(report.obligations.map(r => r.obligation_id), catalog.stateObligations.map(r => r.id));
  for (const row of report.obligations) {
    for (const key of ['obligation_id', 'owning_case', 'actual_status']) assert.equal(typeof row[key], 'string');
    assert(Array.isArray(row.unmet_oracle) && row.unmet_oracle.length);
    assert(row.raw_evidence.length && row.cheapest_safe_next_execution);
    assert.equal(row.fullDay137Acceptance, false); assert.equal(row.nextDayOpened, false);
    row.raw_evidence.forEach(verify);
    assert.equal(row.canonical_acceptance_status, 'NOT_ACCEPTED');
  }
  assert.equal(report.fullDay137Acceptance, false); assert.equal(report.nextDayOpened, false);
  return { verdict: 'PASS_RECONCILIATION_SCHEMA_REFERENTIAL_COMPLETENESS_AND_CITED_HASHES_ONLY',
    obligations: 59, uniqueIds: 59, nativeScoped: report.obligations.filter(r => r.actual_status.startsWith('SCOPED_NATIVE')).length,
    localRecipeBound: report.obligations.filter(r => r.catalog_recipe_count).length,
    proposalsStillWithoutNativeStateProof: report.obligations.filter(r => r.catalog_recipe_count === 0 && !r.actual_status.startsWith('SCOPED_NATIVE')).length,
    ...scope };
}

function main() {
  const catalog = read(catalogPath), gate = read(gatePath);
  assert.equal(catalog.sourceFingerprint, gate.source_fingerprint);
  assert.equal(gate.next_day_started, false); assert.equal(gate.exit_gate_passed, false);
  const native = nativeValidation(gate);
  if (process.argv.includes('--verify')) {
    const report = read(folder + '/reconciliation.json');
    const proof = validateReport(report, catalog);
    const manifest = read(folder + '/evidence-manifest.json'); manifest.files.forEach(verify);
    const id = process.argv[process.argv.indexOf('--id') + 1];
    if (process.argv.includes('--id')) assert(report.obligations.some(r => r.obligation_id === id), 'UNKNOWN_ID');
    console.log(JSON.stringify({ ...proof, selectedId: process.argv.includes('--id') ? id : null,
      nativeOracleNegativeControls: native.negativeNativeControls, citedArtifactsVerified: manifest.files.length }));
    return;
  }
  assert(process.argv.includes('--build'), 'USE_EXPLICIT_BUILD_OR_VERIFY');
  assert(!fs.existsSync(path.join(root, folder, 'reconciliation.json')), 'IMMUTABLE_NEW_R25_REPORT');
  for (const p of [catalogPath, gatePath, sourcePath, closurePath, ...nativePaths,
    'scripts/qa/day137/day137-local-state-oracle-r22.mjs', 'scripts/qa/day137/close-day137-local-states-r22.mjs']) cite(p, 'source_anchor');
  const obligations = collect(catalog, native, gate);
  const report = { schema_version: 1, task_id: 'D137-STATE-RECONCILIATION-20261006-R25',
    generated_at: new Date().toISOString(), source_fingerprint: gate.source_fingerprint,
    claims: [{ id: 'SCOPE', text: 'LOCAL-only reconciliation; not full Day137 acceptance; no next Day opened; no canonical promotion.' },
      { id: 'NATIVE', text: 'Nine native R22/R22b state journeys revalidated against exact checkpoint identity and semantic oracle; first runner exit 1 is preserved.' },
      { id: 'GAPS', text: '59 obligations comprise 44 recipe-bound groups, 9 scoped-native groups, and 6 proposal groups lacking native-state acceptance. Provider baseline candidates are not a complete provider_verified state journey.' }],
    citations: [...cited.values()], assumptions: ['Catalog R22 is the frozen state inventory; R24C gate is current progress anchor. No catalog acceptance status is modified.',
      'Historical local response/SQL PASS is evidence at its own source fingerprint, not automatic final state acceptance.'],
    tool_summary: toolSummary,
    blockers: ['44 groups need explicit state predicate/effect/privacy reconciliation and final-source validity review; raw recipe counts are not accepted-state counts.',
      'Five PRIVATE_MEDIA proposal states plus AUTH:provider_verified require a fresh real-boundary execution envelope; current R24 envelope is closed.',
      'Independent complete state/field/effect/privacy acceptance review, security signoff and whole-Day quality gates remain outside this local subtask.'],
    validation: { schemaValidation: 'SEE_VALIDATION_JSON', citedHashes: 'SECOND_READ_REQUIRED', nativeOracleNegativeControls: 9,
      sourceManifestFilesVerified: native.sourceFilesVerified }, obligations, ...scope };
  const proof = validateReport(report, catalog);
  const bad = structuredClone(report); bad.obligations.pop(); assert.throws(() => validateReport(bad, catalog));
  const duplicate = structuredClone(report); duplicate.obligations[0] = duplicate.obligations[1]; assert.throws(() => validateReport(duplicate, catalog));
  write('reconciliation.json', report);
  write('validation.json', { ...proof, nativeSemanticOracle: native.result, negativeNativeControls: 9,
    negativeCompletenessControls: 2, sourceManifestFilesVerified: native.sourceFilesVerified,
    reconciliation: ref(folder + '/reconciliation.json'), taskContract: ref(folder + '/task-contract.json') });
  const summary = { claims: report.claims,
    citations: [{ path: catalogPath, line_start: 1, line_end: 6 }, { path: gatePath, line_start: 1, line_end: 12 },
      { path: 'scripts/qa/day137/day137-local-state-oracle-r22.mjs', line_start: 5, line_end: 10 }],
    assumptions: report.assumptions, tool_summary: report.tool_summary, blockers: report.blockers,
    validation: { ...proof, reconciliation: ref(folder + '/reconciliation.json'), directPayloadValidationPending: true } };
  write('summary.json', summary);
  write('report.md', `# Day137 R25 — Đối soát LOCAL\n\nKhông phải nghiệm thu toàn Day137; không mở Day tiếp theo; không promotion.\n\n59 nghĩa vụ: 44 nhóm có recipe/bằng chứng local nhưng chưa đóng oracle state; 9 hành trình native R22/R22b được kiểm tra lại; 6 proposal chưa có native state proof.\n\n6 nhóm cần boundary thật: PRIVATE_MEDIA staging, verified, expired, direct_public_bypass, cleaned; AUTH provider_verified. R24 verify-email baseline không chứng minh verify-replay.\n\nLệnh chỉ đọc: \`node scripts/qa/day137/reconcile-day137-states-r25.mjs --verify\`. Lệnh này đóng kiểm tra tính toàn vẹn và oracle của bằng chứng native có sẵn, không đóng acceptance Day137.\n\n[JSON 59 nghĩa vụ](<${root.replaceAll('\\', '/')}/${folder}/reconciliation.json>) — [Validator](<${root.replaceAll('\\', '/')}/${folder}/validation.json>)\n\nContext guard không tìm thấy log đúng định danh task; đã dùng trực tiếp gate, catalog, packets gốc. Biome không sẵn; Node và deterministic validators dùng thay cho syntax/schema proof; không cài runtime.\n`);
  const outputs = ['task-contract.json', 'guard-contract.json', 'reconciliation.json', 'validation.json', 'summary.json', 'report.md']
    .map(n => ref(folder + '/' + n));
  outputs.push(ref('scripts/qa/day137/reconcile-day137-states-r25.mjs'));
  const files = [...new Map([...cited.values(), ...outputs].map(r => [r.path, r])).values()];
  files.forEach(verify);
  write('evidence-manifest.json', { schemaVersion: 1, files, count: files.length, ...scope });
  const payload = JSON.stringify(summary);
  assert(payload.length <= 16000, 'SUMMARY_OPAQUE_TRANSPORT_LIMIT');
  console.log(JSON.stringify({ ...proof, citedArtifactsVerified: files.length,
    payload_sha256: sha(Buffer.from(payload)), summary_b64url: Buffer.from(payload).toString('base64url') }));
}
main();
