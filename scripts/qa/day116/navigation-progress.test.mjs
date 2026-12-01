import assert from 'node:assert/strict';
import {test} from 'node:test';
import {read} from '../day113/reconcile.mjs';
import {NAV,OUT} from './navigation-closure.mjs';
import {NEW_BINDINGS,validateProgress} from './navigation-progress.mjs';
function fixture() {
  const rows=structuredClone(read(`${OUT}/matrix-initial.json`).rows);
  const source='a'.repeat(64);
  const bindings=NEW_BINDINGS.map(([state_id,family_id])=>({state_id,family_id,source_fingerprint:source,
    execution:'PASS',current_full_named_results:'PASS',scope:'WIDGET_WITH_DECLARED_DOUBLES',
    test_names:[1,1.3,2].map(s=>`fixture ${state_id} ${family_id} text${s}`),text_scales:[1,1.3,2],
    outcome:'Fixture: actual retry and declared repository result; not device execution.',basis_verified:true,media_count:6}));
  for(const b of bindings)Object.assign(rows.find(r=>r.state_id===b.state_id&&r.family_id===b.family_id),
    {status:'TESTED',proof:b,evidence:Array.from({length:6},()=>({path:'fixture',bytes:1,sha256:'b'.repeat(64)}))});
  return {day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,review:'SELF_CHECK',native:'NOT_RUN',
    source_fingerprint:source,rows,counts:{total:150,tested:93,not_applicable_verified:5,review_required:51,reconciliation_required:1},
    open_binding_count:52,production_allowlist:[NAV],production_delta:[NAV],new_bindings:bindings,
    nav:{red:{exit_code:1,failed:['D116 C05 actual Rescue nav glyphs at 320 text1.3']},green:{exit_code:0,failed:[]},
      actual_rescue_cases:3,adaptive_cases:81,original_assets_colors_routes_proven:true},
    full:{exit_code:0,passed:1102,failed:[],skipped:['production logout revokes refresh and access tokens across sessions'],
      skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},
    analyze:{exit_code:0},build:{exit_code:0},cleanup:{decision:'PASS'},provenance:{decision:'PASS'}};
}
test('positive progress retains BLOCKED Day acceptance',()=>assert.equal(validateProgress(fixture()).day_acceptance,'BLOCKED'));
for(const [name,change] of [
  ['invent Day PASS',d=>d.decision='PASS'],['advance Day',d=>d.next_day_started=true],
  ['unauthorized production diff',d=>d.production_delta.push('mobile/lib/app/router/app_router.dart')],
  ['missing RED',d=>d.nav.red.exit_code=0],['wrong RED cause',d=>d.nav.red.failed=['compile error']],
  ['navigation not GREEN',d=>d.nav.green.exit_code=1],['no real Rescue proof',d=>d.nav.actual_rescue_cases=0],
  ['duplicate row',d=>d.rows[0]=d.rows[1]],['missing row',d=>d.rows.pop()],
  ['missing binding',d=>d.new_bindings.pop()],['stale source',d=>d.new_bindings[0].source_fingerprint='c'.repeat(64)],
  ['failed owner proof',d=>d.new_bindings[0].execution='FAIL'],
  ['not in final full',d=>d.new_bindings[0].current_full_named_results='NOT_RUN'],
  ['missing media',d=>d.new_bindings[0].media_count=0],
  ['N/A without basis',d=>d.new_bindings[0].basis_verified=false],
  ['full nonzero',d=>d.full.exit_code=1],['new skip',d=>d.full.skipped.push('new skipped obligation')],
  ['hidden pending',d=>d.open_binding_count=0],['native claim',d=>d.native='PASS'],
  ['independent claim',d=>d.review='INDEPENDENT'],['cleanup fail',d=>d.cleanup.decision='FAIL'],
  ['provenance fail',d=>d.provenance.decision='FAIL'],
])test(`reject ${name}`,()=>{const d=fixture();change(d);assert.throws(()=>validateProgress(d));});
