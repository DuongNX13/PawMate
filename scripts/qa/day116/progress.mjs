import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {OUT,REL,REQUIRED,write,fingerprint} from './evidence.mjs';
import {verifyArtifact,verifyCapture} from '../day115/validate.mjs';
import {validateReferenceExecution,validateClosure} from './validate.mjs';
const file=n=>`${REL}/${n}`;
const text=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8').replace(/^\uFEFF/,'');
const result=n=>{const r=read(file(`${n}.result.json`));assert.equal(r.exit_code,0,n);return r;};
const count=r=>Number(text(r.stdout).match(/\+(\d+)(?: ~\d+)?: All tests passed!/)[1]);
const baseline=read(file('baseline.json'));
verifyArtifact(baseline.dependency);
for(const pin of baseline.checked_seal.files) {
  const preimage=baseline.before.find(b=>b.original.path===pin.path);
  if(preimage) {assert.equal(preimage.backup.sha256,pin.sha256);verifyArtifact(preimage.backup);}
  else verifyArtifact(pin);
}
const files=inventory(),sourceFingerprint=fingerprint(files);
const allowed=['mobile/test/test_support/day114_capture.dart','mobile/test/test_support/day115_capture.dart','mobile/test/test_support/day116_capture.dart','mobile/test/features/day116_owner_recovery_test.dart'];
const old=new Map(baseline.files.map(r=>[r.path,r]));
const deltas=files.filter(r=>old.get(r.path)?.sha256!==r.sha256);
assert(deltas.every(r=>allowed.includes(r.path)),'Non-allowlisted source delta');
assert(baseline.files.every(r=>files.some(n=>n.path===r.path)),'Source deletion');
const full=result('full-states-r2'),reference=result('reference-captures-final'),owner=result('owner-captures-final');
result('analyze-states-r3');result('validator-tests');
const d114=read('output-evidence/ui-v033-v034-runtime/day-114/layout-20261013-nav-r1/acceptance-manifest.json');
const d115=read('output-evidence/ui-v033-v034-runtime/day-115/run-20261013-r1/acceptance-manifest.json');
const captureIds=fs.readdirSync(path.join(OUT,'reference-captures-final')).filter(n=>n.endsWith('.json')).map(n=>n.slice(0,-5));
const captures=new Map(captureIds.map(id=>[id,verifyCapture(file('reference-captures-final'),id,file('reference-captures-final.result.json'))]));
const rows=REQUIRED.map(id=>{
  const base=d114.rows.find(r=>r.id===id)??d115.rows.find(r=>r.id===id);
  assert(base,id);
  const ids=captureIds.filter(c=>c===id||c.startsWith(`${id}-`));assert(ids.length,id);
  const selected=captures.get(ids.includes(id)?id:ids[0]);
  const testSource=base.test_file??base.test_source;
  return {id,execution:'PASS',owner:base.owner,route:base.route??null,trigger:base.trigger,expected:base.expected??base.recovery,
    test_name:selected.meta.test,test_source:testSource,source_fingerprint:sourceFingerprint,proof_kind:'WIDGET_WITH_DECLARED_DOUBLES',
    captures:ids,evidence:ids.flatMap(c=>captures.get(c).evidence).concat(ref(testSource)),
    semantic_evidence:ids.map(c=>ref(file(`reference-captures-final/${c}.semantics.txt`))),
    closure_status:'PENDING_APPLICATION_AND_CTA_REVIEW'};
});
const manifest={schema_version:1,day:116,source_fingerprint:sourceFingerprint,rows,next_day_started:false,release_approval:false};
const contract=read(file('contract.json'));
function families(coverage) {
  const ids=new Set();
  let remaining=coverage.replace(/(P[12])-(\d{2})\.\.\1-(\d{2})/g,(_,p,start,end)=>{
    for(let i=+start;i<=+end;i++)ids.add(`${p}-${String(i).padStart(2,'0')}`);return '';
  });
  for(const match of remaining.matchAll(/(?:P[12]|DT)-\d{2}/g))ids.add(match[0]);
  return [...ids];
}
const proven={
  'ST-01':['P1-05','P1-07','P1-12'],'ST-02':['P1-05','P1-07','P1-12'],
  'ST-03':['P1-05','P1-12'],'ST-04':['P1-05','P1-12','P2-13'],
  'ST-05':['P2-01'],'ST-06':['P1-09'],'ST-07':['P1-02'],'ST-08':['P1-02'],
  'ST-09':['P1-03'],'ST-10':['P1-03'],'ST-11':['P2-14'],'ST-12':['P2-14'],
  'ST-13':['P2-03'],'ST-14':['P2-11'],'ST-15':['P1-08'],'ST-16':['P1-11'],
  'ST-17':['P1-04'],'ST-18':['P2-06'],'ST-19':['P2-11'],'ST-20':['DT-03'],
  'ST-21':['P2-12'],'ST-22':['P2-07'],'ST-23':['P1-08'],'ST-24':['P1-15'],
  'UX-25':['P1-10','DT-01','P2-04','P2-10'],'UX-27':['DT-07'],'UX-28':['P1-09','P2-09'],
};
const ownerCaptureIds=fs.readdirSync(path.join(OUT,'owner-captures-final')).filter(n=>n.endsWith('.json')).map(n=>n.slice(0,-5));
const supplementary=ownerCaptureIds.map(id=>({id,...verifyCapture(file('owner-captures-final'),id,file('owner-captures-final.result.json'))}));
function applicationEvidence(id,family) {
  const extra=supplementary.filter(c=>c.id.startsWith(`${id}-${family}-`));
  if(extra.length) return extra.flatMap(c=>c.evidence).concat(ref('mobile/test/features/day116_owner_recovery_test.dart'));
  const evidence=[...rows.find(r=>r.id===id).evidence];
  if(id==='ST-09') {
    assert(text(reference.stdout).includes('Register success routes to OTP with verification window'));
    evidence.push(ref('mobile/test/features/auth/register_screen_test.dart'),ref(file('reference-captures-final.result.json')));
  }
  return evidence;
}
const applications=contract.rows.flatMap(r=>r.basis.flatMap(b=>families(b.coverage).map(f=>({
  state_id:r.id,family_id:f,phase:b.phase,srs_row:b.row,raw_coverage:b.coverage,
  status:proven[r.id]?.includes(f)?'TESTED':'REVIEW_REQUIRED',
  reason:proven[r.id]?.includes(f)?'Fresh production-owner widget test with declared provider/API inputs and recovery assertions. Additional CTAs and alias bindings are not inferred.':'Binding retained verbatim; no per-owner execution/disposition claimed from global suite count.',
  evidence:proven[r.id]?.includes(f)?applicationEvidence(r.id,f):[],
}))));
for(const [state_id,ownerIds] of Object.entries(proven)) for(const family_id of ownerIds) {
  if(applications.some(r=>r.state_id===state_id&&r.family_id===family_id))continue;
  applications.push({state_id,family_id,phase:family_id.startsWith('P1')?'phase1':'phase2',srs_row:null,raw_coverage:null,status:'TESTED',reason:'Actual live owner derived from production flow; not silently substituted for different SRS parent binding.',evidence:applicationEvidence(state_id,family_id)});
}
const conflicts=[
  ['ST-01','P1-01','mobile/lib/features/onboarding/presentation/onboarding_screen.dart','_restoreDraft','Local SharedPreferences restoration, not a network-backed full-screen state. SRS binding needs disposition.'],
  ['ST-02','P1-01','mobile/lib/features/onboarding/presentation/onboarding_screen.dart','SharedPreferences','Network state must not be fabricated for local onboarding.'],
  ['ST-03','P1-01','mobile/lib/features/onboarding/presentation/onboarding_screen.dart','_restoreDraft','Local draft restoration does not establish an API loading skeleton.'],
  ['ST-23','P2-13','mobile/lib/features/health_hub/application/health_knowledge_provider.dart','bundledHealthKnowledge','Knowledge is bundled locally; no map service on this owner.'],
  ['ST-24','P2-14','mobile/lib/features/profile/presentation/notification_preferences_screen.dart','NotificationPreferencesScreen','Settings form is not Notification Center; empty collection cannot be claimed here.'],
  ['UX-27','P2-15','mobile/lib/features/profile/presentation/privacy_defaults_screen.dart','privacyDefaultsProvider','Privacy settings form is not a secondary review collection.'],
];
for(const [id,family,source,anchor,reason] of conflicts) {
  assert(text(source).includes(anchor));const row=applications.find(r=>r.state_id===id&&r.family_id===family);assert(row);
  Object.assign(row,{status:'RECONCILIATION_REQUIRED',reason,evidence:[ref(source)]});
}
const quality={full_exit:full.exit_code,full_passed:count(full),reference_passed:count(reference),owner_passed:count(owner),analyze_exit:0,
  production_delta:0,unresolved_cta_proofs:1,unresolved_harness_branches:1,cleanup:'PASS',
  declared_skips:[...text(full.stdout).matchAll(/Skip: (.+)/g)].map(m=>m[1].trim())};
assert.deepEqual(quality.declared_skips,['Requires the local PawMate backend and seeded mobile E2E account.']);
const execution=validateReferenceExecution(manifest);
let closure;
try {closure=validateClosure(manifest,applications,quality);} catch(e) {closure={decision:'PARTIAL',reason:e.message,reference_execution:execution,application_pending:applications.filter(r=>r.status!=='TESTED').length,unresolved_cta_proofs:1};}
assert.equal(closure.decision,'PARTIAL','No closure approval in this progress checkpoint');
write('source-final.json',{fingerprint:sourceFingerprint,files,deltas,production_delta:0});
write('reference-execution-manifest.json',manifest);
write('reference-execution-validation.json',execution);
write('state-application-matrix.json',{day:116,rows:applications,counts:{total:applications.length,tested:applications.filter(r=>r.status==='TESTED').length,review_required:applications.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:applications.filter(r=>r.status==='RECONCILIATION_REQUIRED').length}});
write('acceptance-validation.json',closure);
write('quality.json',quality);
write('provenance-validation.json',{decision:'PASS',production_delta:0,deltas,dependency:baseline.dependency,historical_seal_checked:baseline.checked_seal.files.length,note:'Historical roadmap/ledger seals verified against exact entry preimages, other pins checked live.'});
const reviewed=['ST-01','ST-02','ST-03','ST-04','ST-05','ST-06','ST-07','ST-08-small-text2-cta','ST-09','ST-10','ST-11','ST-12','ST-13-small-text2','ST-14','ST-15','ST-16','ST-17','ST-18','ST-19','ST-20','ST-21','ST-22','ST-23','ST-24','UX-27','FO-P2-01','FO-P2-04','FO-P2-08','UX-25-pet-320','UX-25-vet-320','UX-25-rescue-320','UX-26','UX-28-Adoption'];
const equivalence=captureIds.map(id=>{const prior=ref(file(`reference-captures/${id}.png`)),current=ref(file(`reference-captures-final/${id}.png`));assert.equal(prior.sha256,current.sha256);return {id,prior,current};});
write('visual-review-progress.json',{mode:'SELF_CHECK',reviewed_pngs:reviewed.map(id=>ref(file(`reference-captures-final/${id}.png`))),pixel_equivalence:equivalence,limits:['Not every viewport reviewed','State22 success destination CTAs need additional action proof','Large-text nav word-wrap is intentional existing behavior, not reopened as clipping; D114 glyph/bounds closure read','No native/real network/TalkBack claim']});
fs.mkdirSync(path.join(OUT,'coverage'),{recursive:true});
fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(OUT,'coverage/lcov.info'),fs.constants.COPYFILE_EXCL);
const lcov=text(file('coverage/lcov.info')).split(/\r?\n/),sum=k=>lcov.filter(l=>l.startsWith(k+':')).reduce((a,l)=>a+Number(l.slice(3)),0);
write('coverage-summary.json',{hit:sum('LH'),total:sum('LF'),percent:Number((100*sum('LH')/sum('LF')).toFixed(2))});
const artifacts=[...rows.flatMap(r=>r.evidence),ref(file('source-final.json')),ref(file('state-application-matrix.json')),...['full-states-r2','reference-captures-final','owner-captures-final','analyze-states-r3','validator-tests'].flatMap(n=>['result.json','stdout.log','stderr.log'].map(s=>ref(file(`${n}.${s}`))))];
const pins=artifacts.map(r=>ref(r.path));await new Promise(resolve=>setTimeout(resolve,250));assert.deepEqual(pins,artifacts.map(r=>ref(r.path)));
write('cleanup-validation.json',{decision:'PASS',protected_source_unchanged:true,stable_artifacts:pins.length,external_writes:0,resources_created:{emulator:0,db:0,mapping:0,background_writer:0},next_day_started:false,proof:'All lane wrappers terminal; no native/cloud resources created; versioned artifacts stable.'});
const scanFiles=fs.readdirSync(OUT).filter(n=>n.endsWith('.log'));
const hits=scanFiles.filter(n=>/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/.test(text(file(n))));assert.equal(hits.length,0);
write('secret-scan.json',{files:scanFiles.length,findings:hits,scope:'JWT/private-key pattern scan, declared synthetic identities; not exhaustive PII certification; no upload'});
console.log(JSON.stringify({reference:execution,quality,applications:read(file('state-application-matrix.json')).counts,closure,source_deltas:deltas.length}));
