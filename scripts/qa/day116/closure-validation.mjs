import assert from 'node:assert/strict';
import {verifyArtifact} from '../day115/validate.mjs';

const MAP='mobile/lib/features/rescue/presentation/rescue_map_screen.dart';
const key=r=>`${r.state_id}/${r.family_id}/${r.phase}`;

// A separate R9 contract preserves old validators and their historical result.
// A permitted product correction is not a blanket waiver of production_delta.
export function validateBoundedClosure(contract, baseline, verify=verifyArtifact) {
  assert.equal(contract.day,116);
  assert.equal(contract.contract_revision,'R9_BOUNDED_RECOVERY');
  assert.match(contract.source_fingerprint,/^[a-f0-9]{64}$/);
  assert.equal(baseline.rows.length,150);
  assert.equal(contract.rows.length,150,'Missing application');
  assert.equal(new Set(contract.rows.map(key)).size,150,'Duplicate application');
  assert.deepEqual(contract.rows.map(key).sort(),baseline.rows.map(key).sort());
  for(const row of contract.rows) {
    assert(['TESTED','NOT_APPLICABLE_VERIFIED'].includes(row.status),`Unresolved ${key(row)}`);
    assert(row.evidence?.length,'Missing evidence');
    row.evidence.forEach(verify);
    if(row.status==='NOT_APPLICABLE_VERIFIED') {
      assert(row.disposition?.srs?.length && row.disposition?.route?.length && row.disposition?.source?.length,'Source-free N/A');
      assert.equal(row.disposition.unresolved_requirement_conflict,false);
      for(const refs of [row.disposition.srs,row.disposition.route,row.disposition.source])refs.forEach(verify);
      assert(row.disposition.reason);
    } else {
      const proof=row.proof;
      assert.equal(proof?.execution,'PASS','TESTED with non-PASS execution');
      assert(proof.test_name && proof.outcome,'Missing behavioral outcome');
      assert.equal(proof.source_fingerprint,contract.source_fingerprint,'Stale witness');
      assert.equal(proof.command_exit,0);
      assert.equal(proof.test_done_result,'success');
      assert.equal(proof.skipped,false);
      assert(proof.capture?.length,'No contextual capture');
      for(const media of proof.capture) {
        assert.equal(media.test_name,proof.test_name,'Screenshot from another case');
        assert.equal(media.source_fingerprint,contract.source_fingerprint);
        media.artifacts.forEach(verify);
      }
    }
  }
  const d=contract.deviation;
  assert.deepEqual(d.allowed_production_paths,[MAP]);
  assert.deepEqual(d.production_changes.map(c=>c.path),[MAP],'Unauthorized production diff');
  const c=d.production_changes[0];
  assert.equal(c.before.path.endsWith('/before/'+MAP),true);
  assert.equal(c.after.path,MAP);
  assert.notEqual(c.before.sha256,c.after.sha256);
  [c.before,c.after,d.diff,d.authority].forEach(verify);
  assert.equal(d.red.exit_code,1);
  assert.equal(d.green.exit_code,0);
  assert.equal(d.red.oracle,'ACTUAL_RETRY_HIT_TEST');
  assert.equal(d.green.oracle,'ACTUAL_RETRY_AND_LOCATION_QUERY');
  assert.deepEqual(d.green.scales,[1,1.3,2]);
  assert.equal(d.green.location_calls_after,2);
  assert.equal(d.green.api_calls_after,2);
  [...d.red.evidence,...d.green.evidence].forEach(verify);
  assert.equal(contract.reference_count,36);
  assert.equal(contract.flag_off_count,8);
  for(const gate of ['full','analyze','build','cleanup','provenance']) {
    assert.equal(contract.quality[gate].decision,'PASS',gate);
    assert(contract.quality[gate].evidence?.length,`No gate evidence: ${gate}`);
    contract.quality[gate].evidence.forEach(verify);
  }
  for(const gate of ['full','analyze','build'])assert.equal(contract.quality[gate].exit_code,0,gate);
  assert(contract.quality.full.passed>0,'Zero selected tests');
  assert.equal(contract.quality.full.failed,0);
  assert.deepEqual(contract.quality.full.skips,['Requires the local PawMate backend and seeded mobile E2E account.']);
  assert.equal(contract.quality.provenance.unauthorized_delta,0);
  assert.equal(contract.quality.cleanup.active_owned_processes,0);
  for(const id of ['C03','C04','C05','H05','H12','H16']) {
    const o=contract.obligations[id];
    assert.equal(o?.decision,'PASS',id);
    assert(o.evidence?.length,id);o.evidence.forEach(verify);
  }
  assert.equal(contract.open_product_defects,0);
  assert.equal(contract.next_day_started,false);
  return {decision:'PASS',day:116,applications:150,contract_revision:contract.contract_revision};
}
