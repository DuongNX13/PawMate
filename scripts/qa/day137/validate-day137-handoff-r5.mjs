import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
import { sha256 } from './validate-day137-pack.mjs';
const root = path.resolve(import.meta.dirname, '../../..');
const contractPath = 'scripts/qa/day137/day137-acceptance-handoff-contract-r5.json';
const read = p => JSON.parse(fs.readFileSync(path.resolve(root, p), 'utf8'));
const contract = read(contractPath), gate = read(contract.gatePath);
const receiptPath = 'output-evidence/security/day137/d137-acceptance-local-20261002-r1/handoff-validation.json';
assert(!fs.existsSync(path.join(root, receiptPath)), 'GUARD_ALREADY_EXECUTED');
assert.equal(contract.guardCallsAlreadyUsed + 1, contract.maxGuardValidationCalls);
assert.deepEqual(Object.keys(gate).sort(), [...contract.requiredKeys].sort());
for (const [k, t] of Object.entries(contract.types)) assert.equal(Array.isArray(gate[k]) ? 'array' : typeof gate[k], t, k);
assert.equal(gate.schema_version, 1); assert.equal(gate.day, 137); assert.equal(gate.decision, 'PARTIAL');
assert.equal(gate.execution_status, 'IN_PROGRESS'); assert.equal(gate.exit_gate_passed, false);
assert.equal(gate.previous_progress_gate.path, contract.requiredPriorGate);
assert(Object.values(gate.next_day).every(v => v === 'NOT_STARTED_ENTRY_NOT_SATISFIED'));
assert.equal(gate.current_results.resource_state_contract_complete, false);
assert.equal(gate.current_results.complete_explicit_baseline_field_bindings, 0);
assert(gate.blockers.some(b => b.id === 'D137-B02' && b.status === 'OPEN'));
assert(gate.blockers.some(b => b.id === 'D137-B05' && b.status === 'CLOSED_NEW_VERSION_ONLY'));
for (const k of ['runtimeCalls','cloudCalls','remoteFixtureWrites']) assert.equal(gate.scope_budget[k], 0);
for (const k of ['production','policyBucket','oldGates']) assert.equal(gate.protected_changes[k], false);
const verify = (r, prior = false) => {
  assert(r && typeof r.path === 'string' && Number.isSafeInteger(r.bytes) && r.bytes >= 0 && /^[a-f0-9]{64}$/.test(r.sha256));
  const resolved = fs.realpathSync(path.resolve(root, r.path));
  if (path.isAbsolute(r.path)) assert.equal(resolved.toLowerCase(), fs.realpathSync(contract.sharedCheckpointPath).toLowerCase());
  else { assert(resolved.startsWith(root + path.sep));
    if (!prior) assert(contract.allowedEvidenceRoots.some(prefix => r.path.startsWith(prefix))); }
  const b = fs.readFileSync(resolved); assert.equal(b.length, r.bytes); assert.equal(sha256(b), r.sha256);
  return b;
};
const refs = Object.values(gate).filter(v => v?.path && v.sha256); refs.forEach(r => verify(r));
const manifest = JSON.parse(verify(gate.manifest)); assert.equal(manifest.fileCount, manifest.files.length);
assert.equal(new Set(manifest.files.map(r => r.path)).size, manifest.fileCount); manifest.files.forEach(r => verify(r));
const previous = JSON.parse(verify(gate.previous_progress_gate));
const priorManifest = JSON.parse(verify(previous.manifest)); priorManifest.files.forEach(r => verify(r, true));
const older = JSON.parse(verify(priorManifest.priorFrozenManifest)); older.files.forEach(r => verify(r, true));
const protectedManifest = read('output-evidence/security/day137/d137-entry-20261001-r1/source-manifest.json');
protectedManifest.files.forEach(r => verify(r, true));
assert.equal(priorManifest.files.length, 265); assert.equal(older.files.length, 414); assert.equal(protectedManifest.files.length, 1105);
const folder = 'output-evidence/security/day137/d137-acceptance-local-20261002-r1/';
const summary = read(folder + 'summary.json'), final = read(folder + 'identity-correction-validation.json');
assert.equal(gate.current_results.assertion_executions, summary.assertionExecutions);
assert.equal(gate.current_results.independent_field_assertions, summary.fieldAssertions);
assert.equal(gate.current_results.baseline_status_compatible, summary.baselineCoverage.statusCompatible);
assert.equal(gate.current_results.local_tests_pass, final.tests); assert.deepEqual(gate.current_results.new_pure_harness_coverage, final.coverage);
assert(final.coverage.lines >= 80 && final.tests === 183 && final.failed === 0 && final.skipped === 0);
const acceptance = JSON.parse(verify(gate.acceptance_validation)), cleanup = JSON.parse(verify(gate.cleanup_validation));
assert.equal(acceptance.verdict, 'PARTIAL'); assert.equal(acceptance.exitGatePassed, false);
assert.equal(cleanup.verdict, 'PASS_REVALIDATED_PRIOR_PROVENANCE'); assert.equal(cleanup.proofNotNewLiveReadback, true);
const review = JSON.parse(verify(gate.independent_review));
assert(review.findings.some(f => f.id === 'F1' && f.disposition === 'ACCEPTED_OPEN'));
assert(review.findings.some(f => f.id === 'F2' && f.disposition === 'ACCEPTED_OPEN'));
const correction = verify(review.correction).toString('utf8');
assert(correction.includes(final.sourceSha256) && correction.includes(final.testsSha256) && correction.includes('F3-R5-01: RESOLVED'));
const report = verify(gate.report).toString('utf8');
const links = [...report.matchAll(/\[[^\]]+\]\(<([A-Z]:\/[^>]+)>\)/g)];
assert(links.length >= 6 && links.every(m => fs.existsSync(m[1])));
assert(!/\[[^\]]+\]\([A-Z]:[\\/]/.test(report), 'UNWRAPPED_LOCAL_LINK');
const boundary = read(folder + 'local-boundary-validation.json'); assert.equal(boundary.verdict, 'PASS_LOCAL_BOUNDARY');
assert.equal(boundary.laneProcessesAtPreFreeze.length, 0);
const integrity = JSON.parse(verify(gate.integrity_validation)); assert.equal(integrity.verdict, 'PASS_STABLE_HASHES');
assert(integrity.secretScan.positiveControl && integrity.secretScan.detectedSecrets === 0);
const receipt = { verdict: 'PASS_HANDOFF_INTEGRITY_ONLY', dayAcceptance: 'PARTIAL', exactSchema: true,
  runtimeCalls: 0, cloudCalls: 0, contract: { path: contractPath, bytes: fs.statSync(path.join(root, contractPath)).size,
    sha256: sha256(fs.readFileSync(path.join(root, contractPath))) },
  gate: { path: contract.gatePath, bytes: fs.statSync(path.join(root, contract.gatePath)).size,
    sha256: sha256(fs.readFileSync(path.join(root, contract.gatePath))) },
  frozenFiles: manifest.fileCount, priorFiles: 679, protectedFiles: 1105, clickableLinks: links.length,
  guardValidationCallsTotal: 2, maxGuardValidationCalls: 2, exitCode: 0,
  command: 'node scripts/qa/day137/validate-day137-handoff-r5.mjs', verifiedAt: new Date().toISOString() };
fs.writeFileSync(path.join(root, receiptPath), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(receipt));
