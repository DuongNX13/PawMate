import assert from 'node:assert/strict';
import {responsiveInventory} from './entry.mjs';
import {verifyArtifact} from '../day115/validate.mjs';

export const TALKBACK_IDS=['AUTH','HOME-PET','VET','HEALTH','NOTIFICATIONS','RESCUE','ADOPTION-CHAT'].map(s=>`TB-${s}`);
export function validateAcceptance(m,verify=verifyArtifact) {
  assert.equal(m.day,122);
  assert.match(m.source_fingerprint,/^[a-f0-9]{64}$/);
  const required=responsiveInventory().map(r=>r.id).sort();
  assert.equal(m.responsive.length,113);
  assert.deepEqual(m.responsive.map(r=>r.id).sort(),required);
  assert.deepEqual(m.talkback.map(r=>r.id).sort(),[...TALKBACK_IDS].sort());
  for(const row of [...m.responsive,...m.talkback]) {
    assert.equal(row.verdict,'PASS',row.id);
    assert.equal(row.source_fingerprint,m.source_fingerprint);
    assert.equal(row.device_api,35);
    assert.equal(row.proof,'ANDROID_NATIVE');
    assert.match(row.at,/^\d{4}-\d{2}-\d{2}T/);
    assert(row.actual?.trim(),`${row.id}: actual observation required`);
    assert(row.evidence.length>=2);
    row.evidence.forEach(verify);
    verify(row.installed_apk);
  }
  for(const row of m.responsive) {
    assert.equal(row.visual_review,'PASS');
    assert.equal(row.p0_p1_visual_defects,0);
    assert.equal(row.native_metrics,true);
    assert.equal(row.fake_insets,false);
  }
  for(const row of m.talkback) {
    assert.equal(row.service_bound_before,true);
    assert.equal(row.service_bound_after,true);
    assert.equal(row.touch_exploration,true);
    assert(row.focus_event?.type==='TYPE_VIEW_ACCESSIBILITY_FOCUSED');
    assert.equal(row.focus_event.matches_target,true);
    verify(row.focus_event.evidence);
    assert(row.action_outcome?.trim());
    assert.equal(row.video_review,'PASS');
    verify(row.video);
  }
  assert.equal(m.diagnostics.fatal,0);
  assert.equal(m.diagnostics.anr,0);
  assert.equal(m.diagnostics.unreviewed_candidates,0);
  verify(m.diagnostics.evidence);
  for(const k of ['production_smoke','native_ime','system_back','system_permissions','edge_to_edge']) {
    assert.equal(m.native[k].verdict,'PASS',k);
    m.native[k].evidence.forEach(verify);
    assert(m.native[k].evidence.length>=2,k);
  }
  assert.equal(m.cleanup.decision,'PASS');
  verify(m.cleanup.evidence);
  return {decision:'PASS',responsive:113,talkback:7};
}
