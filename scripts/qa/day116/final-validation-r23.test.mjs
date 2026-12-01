import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAcceptance,validateProvenance} from './final-validation-r23.mjs';
import {REQUIRED} from './evidence.mjs';
const sha='a'.repeat(64), pin={path:'synthetic-only',sha256:sha,bytes:1};
const verify=p=>{assert.equal(p.sha256,sha);assert.equal(p.bytes,1);};
const clone=structuredClone;
function fixture() {
  const t={name:'synthetic outcome assertion',source:'synthetic test',source_pin:pin};
  const p={source_fingerprint:sha,execution:'PASS',outcome:'Synthetic valid parser fixture; not a product proof.',tests:[t],
    captures:[{source_fingerprint:sha,test:t.name,source:t.source,width:320,height:568,
      strategy:'app-root-overlay-composite',exit_code:0,png:pin,json:pin,semantics:pin,receipt:pin}]};
  const rows=Array.from({length:150},(_,i)=>({state_id:`synthetic-${i}`,family_id:'owner',phase:'fixture',
    reason:'Synthetic contract fixture for deterministic negative controls.',status:'TESTED',current_proof:clone(p)}));
  return {day:116,review:'SELF_CHECK',native:'NOT_RUN',next_day_started:false,source_fingerprint:sha,
    rows,original_identity:rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`),
    references:REQUIRED.map(id=>({id,execution:'PASS',owner:'owner',trigger:'trigger',expected:'outcome',current_proof:clone(p)})),
    additional:{C03:clone(p),C04:clone(p),C05:clone(p)},
    quality:{...Object.fromEntries(['full','analyze','build','node'].map(k=>[k,{exit_code:0,receipt:pin}])),coverage:{percent:88}},
    full:{passed:Array.from({length:1268},()=>clone(t)),skipped:['production logout revokes refresh and access tokens across sessions'],
      skip_reasons:['Requires the local PawMate backend and seeded mobile E2E account.']},
    unresolved_harness:0,open_defects:0,visual_review:{decision:'PASS',source_fingerprint:sha,reviewed:[pin]}};
}
test('synthetic valid positive acceptance fixture (not runtime proof)',()=>assert.equal(validateAcceptance(fixture(),verify).decision,'PASS'));
const mutations={
  'missing row':d=>d.rows.pop(),
  'duplicate identity':d=>d.rows[1]=clone(d.rows[0]),
  'untested row':d=>d.rows[0].status='REVIEW_REQUIRED',
  'failed named execution':d=>d.full.passed=[],
  'stale source':d=>d.rows[0].current_proof.source_fingerprint='b'.repeat(64),
  'wrong screenshot owner':d=>d.rows[0].current_proof.captures[0].test='different owner',
  'failed capture command':d=>d.rows[0].current_proof.captures[0].exit_code=1,
  'bad pin':d=>d.rows[0].current_proof.captures[0].png={...pin,sha256:'b'.repeat(64)},
  'missing recovery outcome':d=>d.rows[0].current_proof.outcome='',
  'full nonzero':d=>d.quality.full.exit_code=1,
  'missing reference':d=>d.references.pop(),
  'missing C04':d=>delete d.additional.C04,
  'extra skip':d=>d.full.skipped.push('new skip'),
  'unresolved harness':d=>d.unresolved_harness=1,
  'unresolved defect':d=>d.open_defects=1,
  'N/A without source':d=>{d.rows[0].status='NOT_APPLICABLE_VERIFIED';d.rows[0].disposition={};},
  'pending visual review':d=>d.visual_review.decision='PENDING',
};
for(const [name,mutate] of Object.entries(mutations))test(`reject ${name}`,()=>{
  const d=fixture();mutate(d);assert.throws(()=>validateAcceptance(d,verify));
});
function provenance(){return{day:116,source_fingerprint:sha,production_delta:['allowed'],allowed_production:['allowed'],
  unexpected_delta:[],removed_sources:[],protected:[pin],files:[pin],preimages:[pin],red_green:[pin],
  cleanup:{owned_processes:[],external_writes:0,resources_created:0,settings_changed:0},stability_rechecked:true,next_day_started:false};}
test('synthetic valid provenance fixture',()=>assert.equal(validateProvenance(provenance(),verify).decision,'PASS'));
for(const [name,mutate] of Object.entries({
  'unauthorized production':p=>p.production_delta.push('outside'),
  'removed source':p=>p.removed_sources.push('lost'),
  'remaining writer':p=>p.cleanup.owned_processes.push({pid:1}),
  'no stability reread':p=>p.stability_rechecked=false,
  'protected hash drift':p=>p.protected=[{...pin,sha256:'b'.repeat(64)}],
}))test(`provenance rejects ${name}`,()=>{const p=provenance();mutate(p);assert.throws(()=>validateProvenance(p,verify));});
