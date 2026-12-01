import assert from 'node:assert/strict';
import {REQUIRED} from './evidence.mjs';

export const identity = r => `${r.state_id}/${r.family_id}/${r.phase}`;
const hash = v => assert.match(v, /^[a-f0-9]{64}$/);
const same = (a,b) => assert.deepEqual([...a].sort(), [...b].sort());

export function validateAcceptance(d, verify) {
  assert.equal(d.day,116);
  assert.equal(d.review,'SELF_CHECK');
  assert.equal(d.native,'NOT_RUN');
  assert.equal(d.next_day_started,false);
  hash(d.source_fingerprint);
  assert.equal(d.rows.length,150);
  assert.equal(new Set(d.rows.map(identity)).size,150);
  same(d.rows.map(identity),d.original_identity);
  assert.equal(d.references.length,36);
  same(d.references.map(r=>r.id),REQUIRED);
  assert.equal(new Set(d.references.map(r=>r.id)).size,36);
  for(const r of d.rows) {
    assert.equal(typeof r.reason,'string');
    assert(r.reason.length>20);
    if(r.status==='NOT_APPLICABLE_VERIFIED') {
      const s=r.disposition;
      assert.equal(s.decision,r.status);
      assert.equal(s.state_id,r.state_id);
      assert.equal(s.family_id,r.family_id);
      assert(s.srs.sheet && s.srs.excerpts.length && s.basis && s.reason);
      verify(s.srs.workbook); verify(s.route); verify(s.source);
      continue;
    }
    assert.equal(r.status,'TESTED',identity(r));
    proof(r.current_proof,d,verify);
  }
  for(const r of d.references) {
    assert.equal(r.execution,'PASS');
    assert(r.owner && r.trigger && r.expected);
    proof(r.current_proof,d,verify);
  }
  for(const k of ['C03','C04','C05']) proof(d.additional[k],d,verify);
  for(const k of ['full','analyze','build','node']) {
    assert.equal(d.quality[k].exit_code,0,k);
    verify(d.quality[k].receipt);
  }
  same(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);
  same(d.full.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);
  assert(d.full.passed.length>1267);
  assert(d.quality.coverage.percent>=80);
  assert.equal(d.unresolved_harness,0);
  assert.equal(d.open_defects,0);
  assert.equal(d.visual_review.decision,'PASS');
  assert.equal(d.visual_review.source_fingerprint,d.source_fingerprint);
  assert(d.visual_review.reviewed.length>0);
  d.visual_review.reviewed.forEach(verify);
  return {decision:'PASS',scope:'Day116 widget-owner state/recovery acceptance',
    applications:150,tested:d.rows.filter(r=>r.status==='TESTED').length,
    not_applicable:d.rows.filter(r=>r.status==='NOT_APPLICABLE_VERIFIED').length,
    references:36,native:'NOT_RUN',review:'SELF_CHECK'};
}

function proof(p,d,verify) {
  assert(p,'Missing owner proof');
  assert.equal(p.source_fingerprint,d.source_fingerprint,'Stale proof');
  assert.equal(p.execution,'PASS');
  assert(p.outcome.length>20,'Missing recovery outcome');
  assert(p.tests.length && p.captures.length,'Missing named execution or rendered checkpoint');
  for(const t of p.tests) {
    assert(d.full.passed.some(x=>x.name===t.name && x.source===t.source),`Not executed: ${t.name}`);
    verify(t.source_pin);
  }
  for(const c of p.captures) {
    assert.equal(c.source_fingerprint,d.source_fingerprint);
    assert(p.tests.some(t=>t.name===c.test && t.source===c.source),'Wrong capture owner');
    assert(c.width>0 && c.height>0);
    assert.equal(c.strategy,'app-root-overlay-composite');
    assert.equal(c.exit_code,0);
    for(const k of ['png','json','semantics','receipt']) verify(c[k]);
  }
}

export function validateProvenance(p,verify) {
  assert.equal(p.day,116);
  hash(p.source_fingerprint);
  same(p.production_delta,p.allowed_production);
  assert.equal(p.unexpected_delta.length,0);
  assert.equal(p.removed_sources.length,0);
  for(const v of [...p.protected,...p.files,...p.preimages,...p.red_green]) verify(v);
  assert.equal(p.cleanup.owned_processes.length,0);
  assert.equal(p.cleanup.external_writes,0);
  assert.equal(p.cleanup.resources_created,0);
  assert.equal(p.cleanup.settings_changed,0);
  assert.equal(p.stability_rechecked,true);
  assert.equal(p.next_day_started,false);
  return {decision:'PASS',scope:'Source allowlist, artifact integrity and local cleanup',
    source_fingerprint:p.source_fingerprint,files:p.files.length};
}
