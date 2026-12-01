import assert from 'node:assert/strict';
import {REQUIRED} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';

export function validateReferenceExecution(manifest, verify=verifyArtifact) {
  assert.equal(manifest.day,116);
  assert.match(manifest.source_fingerprint,/^[a-f0-9]{64}$/);
  assert.deepEqual(manifest.rows.map(r=>r.id).sort(),[...REQUIRED].sort());
  for(const r of manifest.rows) {
    assert.equal(r.execution,'PASS',r.id);
    assert.equal(r.source_fingerprint,manifest.source_fingerprint);
    assert(r.owner && r.trigger && r.expected && r.test_name && r.test_source);
    assert(r.evidence.length>=5);
    r.evidence.forEach(verify);
    assert.equal(r.proof_kind,'WIDGET_WITH_DECLARED_DOUBLES');
  }
  return {decision:'PASS',required:36,executed:36,scope:'Reference execution only; not Day116 closure'};
}

export function validateClosure(manifest, applications, quality, verify=verifyArtifact) {
  validateReferenceExecution(manifest,verify);
  assert(applications.length,'Missing state-application matrix');
  const keys=applications.map(r=>`${r.state_id}:${r.family_id}:${r.phase}`);
  assert.equal(new Set(keys).size,keys.length,'Duplicate application identity');
  for(const row of applications) {
    assert(['TESTED','NOT_APPLICABLE_VERIFIED'].includes(row.status),`Unresolved application ${row.state_id}/${row.family_id}: ${row.status}`);
    assert(row.reason && row.evidence.length,'Unproven disposition');
    row.evidence.forEach(verify);
  }
  assert.equal(quality.full_exit,0);
  assert.equal(quality.analyze_exit,0);
  assert.equal(quality.production_delta,0);
  assert.equal(quality.unresolved_cta_proofs,0);
  assert.equal(quality.unresolved_harness_branches,0);
  assert.equal(quality.cleanup,'PASS');
  return {decision:'PASS',scope:'Day116 closure',applications:applications.length};
}
