import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { validateFinalProviderPacket, REQUIRED, ROLES } from './day137-final-provider-oracle-r24c.mjs';
import { validatePhotoRun } from './day137-review-photo-oracle-r27.mjs';

export const TWENTY_IDS = [...REQUIRED, ...ROLES.map(r => `D137-C060-${r}-baseline`)];
export const DEFAULTS = Object.freeze({
  source: 'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json',
  gate: 'docs/management/gates/D137-SECURITY-PROGRESS-20261006-R26.json',
  queue: 'output-evidence/security/day137/d137-review-photo-controls-20261005-r23/remaining-queue.json',
  preparation: 'output-evidence/security/day137/d137-complete20-controls-20261007-r27/preparation-contract.json',
});
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export function validateCampaignOutput(out) {
  safePath(out);
  assert(/^output-evidence\/security\/day137\/[^/]*r27[^/]*$/.test(out), 'OWNED_R27_OUTPUT_REQUIRED');
  return out;
}
function safePath(p) {
  assert(typeof p === 'string' && p.length > 0 && !path.isAbsolute(p));
  assert(!/^[a-z]:|\\|\0/i.test(p) && !p.split('/').some(s => s === '..' || s === '.'), 'UNSAFE_REFERENCE');
  return p;
}
function time(value) {
  assert(typeof value === 'string' && /Z$/.test(value), 'UTC_TIMESTAMP_REQUIRED');
  const result = Date.parse(value); assert(Number.isFinite(result), 'INVALID_TIMESTAMP'); return result;
}
function makeReader(artifacts) {
  const bytes = p => { safePath(p); assert(artifacts.has(p), 'MISSING_ARTIFACT:' + p); return Buffer.from(artifacts.get(p)); };
  const ref = p => { const b = bytes(p); return { path: p, bytes: b.length, sha256: digest(b) }; };
  const verify = r => { assert(r && /^[a-f0-9]{64}$/.test(r.sha256)); assert.deepEqual(ref(r.path), r, 'ARTIFACT_HASH_DRIFT'); return r; };
  const read = p => JSON.parse(bytes(p).toString('utf8'));
  return { ref, verify, read };
}
function verifyManifest(r, freeze, control, record) {
  assert.equal(freeze.verdict, 'PASS_STABLE_SECOND_HASH_READ', 'FREEZE_NOT_PASS');
  assert.equal(freeze.fullDay137Acceptance, false);
  r.verify(freeze.manifest); const manifest = r.read(freeze.manifest.path);
  assert.equal(manifest.fileCount, manifest.files.length);
  assert.equal(new Set(manifest.files.map(f => f.path)).size, manifest.files.length, 'DUPLICATE_MANIFEST_PATH');
  manifest.files.forEach(r.verify);
  const required = ['acceptance-validation.json', 'cleanup-provenance-validation.json', 'canonical-bindings.json', 'request-budget.json', 'envelope.json'].map(n => control + '/' + n);
  required.push(record + '/state-results.json', record + '/fixture.json', record + '/provider-journal.json');
  for (const p of required) assert(manifest.files.some(f => f.path === p), 'UNFROZEN_ARTIFACT:' + p);
  return manifest;
}
function validateClock(envelope, budget, freeze, preparation, envelopeRef) {
  assert.equal(envelope.authorityStatus, 'APPROVED_EXACT_SCOPE', 'AUTHORITY_NOT_APPROVED');
  assert.equal(budget.runId, envelope.runId, 'BUDGET_RUN_IDENTITY');
  assert.equal(budget.envelopeId, envelope.contractId, 'BUDGET_CONTRACT_IDENTITY');
  assert.equal(budget.envelopeSha256, envelopeRef.sha256, 'ENVELOPE_CHANGED');
  const started = time(budget.startedAt), deadline = Math.min(started + envelope.runtimeMinutesMax * 60000, time(preparation.absoluteDeadline));
  assert.equal(budget.deadlineMs, deadline, 'CLOCK_RESET_FORBIDDEN');
  assert(started >= time(preparation.startedAt), 'HISTORICAL_CLOSED_BUDGET_REUSE');
  assert(deadline <= time(preparation.absoluteDeadline), 'OUTSIDE_FROZEN_OUTER_DEADLINE');
  assert(time(budget.closedAt) >= started && time(budget.closedAt) < deadline, 'LATE_CLOSURE');
  assert(time(freeze.frozenAt) >= time(budget.closedAt) && time(freeze.frozenAt) < deadline, 'LATE_OR_ABSENT_FREEZE');
  assert.equal(budget.newRequestsAllowed, false, 'CLOSED_REUSE_ALLOWED');
  assert(!/STOPPED|FAIL|LATE|DEADLINE|NOT_RUN/.test(budget.closure), 'FAILED_CLOSURE');
  assert(typeof budget.closure === 'string' && budget.closure.length > 0);
  for (const k of ['cloud', 'runtime', 'cleanup', 'total']) assert(Number.isSafeInteger(budget[k]) && budget[k] >= 0, 'INVALID_COUNT');
  assert.equal(budget.total, budget.cloud + budget.runtime, 'COUNT_CORRUPTION');
  assert(budget.cloud <= envelope.cloudCallsMax && budget.runtime <= envelope.runtimeCallsMax);
  assert(budget.cleanup <= budget.cloud && budget.cleanup <= envelope.cloudCleanupReserve, 'CLEANUP_CAP');
  assert.equal(envelope.modelEvaluationCallsMax, 0);
  assert.equal(envelope.fullDay137Acceptance, false);
  return { started, deadline };
}
function validateCleanup(cleanup, kind, fingerprint, sourceFiles) {
  assert.equal(cleanup.verdict, 'PASS_EXACT_OWNED_CLEANUP_AND_PROVENANCE', 'CLEANUP_NOT_PASS');
  assert.equal(cleanup.sourceFingerprint, fingerprint); assert.equal(cleanup.sourceFiles, sourceFiles);
  assert.equal(cleanup.fixtureRows, 0); assert.equal(cleanup.redisKeys, 0);
  const fields = kind === 'provider' ? ['authRemaining', 'objectRemaining'] : ['remainingOwnedPrefixEntries'];
  fields.forEach(k => assert.equal(cleanup[k], 0, 'CLEANUP_REMAINS:' + k));
  assert.equal(cleanup.fullDay137Acceptance, false);
}
function loadLane(r, kind, config, preparation, source) {
  const control = safePath(config.control), record = safePath(config.record), get = n => r.read(control + '/' + n);
  assert(control.startsWith('output-evidence/security/day137/') && record.startsWith('output-evidence/security/day137/'));
  assert(!/20261005-r23(?:b)?(?:\/|$)/.test(record), 'R23_STAGED_LATE_FORBIDDEN');
  const freeze = get('freeze-validation.json'), manifest = verifyManifest(r, freeze, control, record);
  assert.equal(manifest.sourceFingerprint, source.sourceFingerprint);
  const envelope = get('envelope.json'), budget = get('request-budget.json');
  const clock = validateClock(envelope, budget, freeze, preparation, r.ref(control + '/envelope.json'));
  r.verify(envelope.authorityApproval); const approval = r.read(envelope.authorityApproval.path);
  assert.equal(approval.kind, 'direct-human-exact-scope'); assert.equal(approval.contractId, envelope.contractId);
  assert.equal(approval.runId, envelope.runId, 'PRIOR_APPROVAL_NOT_REUSABLE');
  assert.equal(envelope.sourceFingerprint, source.sourceFingerprint);
  const acceptance = get('acceptance-validation.json'), cleanup = get('cleanup-provenance-validation.json');
  validateCleanup(cleanup, kind, source.sourceFingerprint, source.files.length);
  const verdict = kind === 'provider' ? 'PASS_FIFTEEN_NATIVE_PROVIDER_BASELINES' : 'PASS_FIVE_SCOPED_NATIVE_REVIEW_PHOTO_CASES';
  assert.equal(acceptance.verdict, verdict, 'ACCEPTANCE_NOT_PASS');
  assert.equal(acceptance.sourceFingerprint, source.sourceFingerprint); assert.equal(acceptance.runId, envelope.runId);
  assert.equal(acceptance.fullDay137Acceptance, false);
  assert.equal(acceptance.nativeCases, kind === 'provider' ? 15 : 5);
  assert.equal(acceptance.packet.path, record + '/state-results.json'); r.verify(acceptance.packet);
  r.verify(acceptance.producer); assert(manifest.files.some(f => f.path === acceptance.producer.path), 'UNFROZEN_PRODUCER');
  const packet = r.read(acceptance.packet.path), fixture = r.read(record + '/fixture.json');
  const journalRaw = r.read(record + '/provider-journal.json');
  const journal = Array.isArray(journalRaw) ? journalRaw : journalRaw.cloudJournal;
  assert(Array.isArray(journal) && journal.length === budget.cloud, 'JOURNAL_COUNT');
  assert.equal(journal.filter(j => j.cleanup).length, budget.cleanup);
  assert.equal(fixture.runId, packet.runId); assert.equal(packet.runId, envelope.runId);
  assert.equal(packet.sourceFingerprint, source.sourceFingerprint); assert.equal(packet.producerHash, acceptance.producer.sha256);
  assert.equal(packet.cases.length, kind === 'provider' ? 15 : 5);
  const identity = { runId: packet.runId, sourceFingerprint: source.sourceFingerprint, producerHash: packet.producerHash };
  if (kind === 'provider') validateFinalProviderPacket(packet, identity);
  else {
    assert.deepEqual(packet.cases.map(c => c.actions[0].role).sort(), [...ROLES].sort(), 'PHOTO_REQUIRED_ROLES');
    validatePhotoRun(packet, fixture, journalRaw, source.sourceFingerprint, packet.producerHash);
  }
  for (const c of packet.cases) {
    for (const k of Object.keys(identity)) assert.equal(c[k], identity[k], 'CASE_IDENTITY:' + k);
    assert(time(c.startedAt) >= clock.started && time(c.endedAt) < clock.deadline, 'LATE_CASE');
    r.verify(c.checkpointRef); const copy = { ...c }; delete copy.checkpointRef;
    assert.deepEqual(r.read(c.checkpointRef.path), copy, 'CHECKPOINT_CONTENT');
    assert(manifest.files.some(f => f.path === c.checkpointRef.path), 'UNFROZEN_CHECKPOINT');
  }
  for (const j of journal) {
    assert.equal(j.headersRedacted, true); assert.equal(j.error, undefined, 'TRANSPORT_ERROR');
    assert(time(j.startedAt) >= clock.started && time(j.endedAt) < clock.deadline, 'LATE_JOURNAL');
    assert(time(j.endedAt) >= time(j.startedAt));
  }
  return { packet, bindings: get('canonical-bindings.json'), budget, envelope, control, freeze, cleanup };
}
function bindLane(r, lane, rows, source, kind) {
  const binding = lane.bindings, expected = kind === 'provider' ? REQUIRED : TWENTY_IDS.slice(15);
  assert.equal(binding.sourceFingerprint, source.sourceFingerprint);
  assert.equal(binding.newBindings, expected.length); assert.equal(binding.fullDay137Acceptance, false);
  assert.deepEqual(binding.bindings.map(b => b.canonicalRequirementId).sort(), [...expected].sort(), 'EXACT_LANE_BINDINGS');
  for (const b of binding.bindings) {
    const row = rows.find(row => row.id === b.canonicalRequirementId);
    const c = lane.packet.cases.find(c => c.id === b.caseId); assert(c, 'MISSING_NATIVE_CASE');
    assert.equal(b.runId, c.runId); assert.equal(b.role, row.role); assert.equal(c.actions[0].role, row.role);
    assert.equal(b.method, row.method); assert.equal(b.path, row.path);
    assert.equal(b.expectedStatus, row.declaredExpectedStatus); assert.equal(c.actions[0].status, row.declaredExpectedStatus);
    if (kind === 'provider') assert.equal(c.canonicalRequirementId, row.id);
    assert.deepEqual(b.source, row.basis, 'CANONICAL_SOURCE_MISMATCH');
    assert.equal(b.finalSourceFingerprint, source.sourceFingerprint);
    for (const basis of b.source) {
      const file = source.files.find(f => f.path === basis.path); assert(file, 'UNKNOWN_SOURCE_BASIS');
      assert.equal(basis.sha256, file.sha256, 'SOURCE_BASIS_DRIFT'); assert(Number.isSafeInteger(basis.line) && basis.line > 0);
    }
    assert.deepEqual(b.checkpoint, c.checkpointRef, 'BINDING_CHECKPOINT'); r.verify(b.checkpoint);
  }
  return binding.bindings;
}

/** Pure validator: the caller supplies immutable bytes; no filesystem, cloud or runtime side effects. */
export function validateTwentyBindings({ artifacts, provider, photo, paths = DEFAULTS }) {
  assert(artifacts instanceof Map); const r = makeReader(artifacts);
  const source = r.read(paths.source), gate = r.read(paths.gate), queue = r.read(paths.queue), preparation = r.read(paths.preparation);
  assert(source.files.length > 0, 'EMPTY_SOURCE_MANIFEST');
  assert.equal(new Set(source.files.map(f => f.path)).size, source.files.length); source.files.forEach(r.verify);
  assert.match(source.sourceFingerprint, /^[a-f0-9]{64}$/);
  assert.equal(gate.source_fingerprint, source.sourceFingerprint); assert.equal(gate.source_files_unchanged, source.files.length);
  const { accepted, required, remaining } = gate.canonical_bindings;
  assert.equal(required, 325, 'CANONICAL_DENOMINATOR_DRIFT');
  assert(Number.isSafeInteger(accepted) && accepted >= 0 && accepted <= required - TWENTY_IDS.length, 'INVALID_PRIOR_ACCEPTANCE');
  assert.equal(remaining, required - accepted, 'REMAINING_COUNT_MISMATCH');
  assert.equal(gate.full_day137_acceptance, false); assert.equal(gate.exit_gate_passed, false);
  assert.equal(queue.sourceFingerprint, source.sourceFingerprint);
  assert.equal(queue.canonicalAccepted, accepted, 'QUEUE_ACCEPTED_MISMATCH'); assert.equal(queue.canonicalRequired, required);
  assert.deepEqual(queue.rows.map(row => row.id).sort(), [...TWENTY_IDS].sort(), 'EXACT_REMAINING_TWENTY');
  assert.equal(new Set(queue.rows.map(row => row.id)).size, 20, 'DUPLICATE_CANONICAL_ID');
  assert.equal(preparation.contractId, 'd137-complete20-r27'); assert.equal(preparation.fullDay137137Acceptance, undefined);
  assert.equal(preparation.fullDay137Acceptance, false);
  const lanes = [loadLane(r, 'provider', provider, preparation, source), loadLane(r, 'photo', photo, preparation, source)];
  assert.notEqual(lanes[0].packet.runId, lanes[1].packet.runId, 'LANE_RUN_COLLISION');
  assert.equal(lanes[0].envelope.cloudCallsMax, 45); assert.equal(lanes[1].envelope.cloudCallsMax, 10);
  assert(lanes.reduce((n, l) => n + l.envelope.runtimeCallsMax, 0) <= preparation.proposedLocalApiCallsMax, 'COMBINED_RUNTIME_CAP');
  assert(lanes.reduce((n, l) => n + l.budget.cloud, 0) <= preparation.proposedCloudCallsMax, 'COMBINED_CLOUD_CAP');
  const bindings = lanes.flatMap((lane, i) => bindLane(r, lane, queue.rows, source, i === 0 ? 'provider' : 'photo'));
  assert.equal(new Set(bindings.map(b => b.canonicalRequirementId)).size, 20);
  return { schemaVersion: 1, verdict: 'PASS_EXACT_TWENTY_CANONICAL_BINDINGS_ONLY', sourceFingerprint: source.sourceFingerprint,
    sourceFilesVerified: source.files.length, previousAccepted: accepted, newBindings: bindings.length,
    explicitBaselineBound: accepted + bindings.length, baselineRequired: required,
    pendingBindings: required - accepted - bindings.length, bindingScopeOnly: true, bindings, fullDay137Acceptance: false,
    gates: { fullStateAcceptance: 'NOT_PASSED', privacy: 'NOT_PASSED', complexity: gate.quality.complexity,
      coveragePolicy: gate.quality.coverage_policy, fullDay137: 'NOT_PASSED' } };
}

function snapshot(root, configs, paths) {
  const artifacts = new Map();
  const add = p => { safePath(p); if (!artifacts.has(p)) artifacts.set(p, fs.readFileSync(path.join(root, p))); };
  Object.values(paths).forEach(add);
  const source = JSON.parse(artifacts.get(paths.source)); source.files.forEach(f => add(f.path));
  for (const config of configs) {
    for (const n of ['freeze-validation.json', 'envelope.json', 'request-budget.json', 'acceptance-validation.json', 'cleanup-provenance-validation.json', 'canonical-bindings.json']) add(config.control + '/' + n);
    const freeze = JSON.parse(artifacts.get(config.control + '/freeze-validation.json')); add(freeze.manifest.path);
    JSON.parse(artifacts.get(freeze.manifest.path)).files.forEach(f => add(f.path));
    const envelope = JSON.parse(artifacts.get(config.control + '/envelope.json')); add(envelope.authorityApproval.path);
  }
  return artifacts;
}
export function cli(argv, { root = path.resolve(import.meta.dirname, '../../..') } = {}) {
  const options = new Map(); assert.equal(argv.length % 2, 0, 'FLAG_VALUE_PAIRS_REQUIRED');
  for (let i = 0; i < argv.length; i += 2) { assert(!options.has(argv[i]), 'DUPLICATE_FLAG'); options.set(argv[i], argv[i + 1]); }
  const allowed = ['--provider-control', '--provider-record', '--photo-control', '--photo-record', '--out', '--source', '--gate', '--queue', '--preparation'];
  for (const k of options.keys()) assert(allowed.includes(k), 'UNKNOWN_FLAG');
  const provider = { control: options.get('--provider-control'), record: options.get('--provider-record') };
  const photo = { control: options.get('--photo-control'), record: options.get('--photo-record') };
  const paths = Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, options.get('--' + k) ?? v]));
  const out = validateCampaignOutput(options.get('--out'));
  const result = validateTwentyBindings({ artifacts: snapshot(root, [provider, photo], paths), provider, photo, paths });
  // Re-read the complete current source inventory before exclusive publication.
  const source = JSON.parse(fs.readFileSync(path.join(root, paths.source), 'utf8'));
  for (const f of source.files) { const b = fs.readFileSync(path.join(root, safePath(f.path))); assert.equal(b.length, f.bytes); assert.equal(digest(b), f.sha256, 'PRE_OUTPUT_SOURCE_DRIFT'); }
  fs.mkdirSync(path.join(root, out), { recursive: true });
  fs.writeFileSync(path.join(root, out, 'twenty-bindings-validation.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify({ verdict: result.verdict, canonical: result.explicitBaselineBound, pendingBindings: result.pendingBindings, fullDay137Acceptance: false }));
  return result;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) cli(process.argv.slice(2));
