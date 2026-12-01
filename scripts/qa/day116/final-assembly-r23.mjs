import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from './evidence.mjs';
import {identity} from './final-validation-r23.mjs';
export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261019-r23';
const R21='output-evidence/ui-v033-v034-runtime/day-116/closure-20261016-r21';
const prior=()=>read(`${R21}/state-application-matrix.json`);
const raw=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8');
export const write=(p,d)=>fs.writeFileSync(path.resolve(ROOT,OUT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});
export function execution(n) {
  const p=`${OUT}/${n}.result.json`, r=read(p);
  assert.equal(r.exit_code,0,n);
  const e=raw(r.stdout).split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)]}catch{return[]}});
  const suites=new Map(e.filter(x=>x.type==='suite').map(x=>[x.suite.id,x.suite.path]));
  if(e.length) {
    assert.equal(e.at(-1).type,'done'); assert.equal(e.at(-1).success,true);
    assert(!e.some(x=>x.type==='error'));
  }
  const tests=e.filter(x=>x.type==='testStart'&&!/^(loading |\()/.test(x.test.name)).map(x=>{
    const end=e.filter(y=>y.type==='testDone'&&y.testID===x.test.id);assert.equal(end.length,1);
    assert.equal(end[0].result,'success');
    const source=suites.get(x.test.suiteID).replace('D:/mp/PawMate/','');
    return {name:x.test.name,source,skip:end[0].skipped,source_pin:ref(source)};
  });
  return {receipt:ref(p),exit_code:0,command:r.command,finished_at:r.finished_at,
    passed:tests.filter(x=>!x.skip),skipped:tests.filter(x=>x.skip).map(x=>x.name),
    skip_reasons:e.filter(x=>x.type==='print'&&x.message.startsWith('Skip: ')).map(x=>x.message.slice(6).trim())};
}
const replacement=[
 ['ST-01','P2-03','D116 R22 ST-01 P2-03'],['ST-02','P2-03','D116 R22 ST-02 P2-03'],
 ['ST-16','P2-02','D116 R22 ST-16 P2-02'],['ST-16','P2-03','D116 R22 ST-16 P2-03'],
 ['ST-01','P2-13','D116 R22 ST-01 P2-13'],['ST-02','P2-13','D116 R22 ST-02 P2-13'],
 ['ST-03','P2-13','D116 R22 ST-03 P2-13'],['ST-03','P1-01','D116 R22 ST-03 P1-01'],
 ['ST-02','P1-02','D116 R23 ST-02 P1-02'],['ST-04','P1-06','D116 R22 ST-04 P1-06'],
 ['ST-15','P2-01','D116 R22 ST-15 P2-01'],['ST-23','P1-10','D116 R22 ST-23 P1-10'],
 ['ST-20','P2-10','D116 R23 ST-20 P2-10'],['ST-24','P2-16','D116 R18 ST-24 P2-16'],
 ['UX-25','DT-07','D116 R23 UX-25 DT-07'],
 ['ST-11','P1-14','D116 R23 C04'],['ST-12','P1-14','D116 R23 C04'],
];
const dispositions=[
 ['ST-15','P1-13','13_Add_Health_Event','mobile/lib/features/health/presentation/add_health_event_screen.dart',
  'Clinic field is a Search input (J81), not GPS selection or Android permission. Specific owner B58 owns health-event validation/save. Generic ST15 coverage is retained but location permission is not applicable to this owner.',[5,58,81]],
 ['UX-25','P2-14','14_Notification_Preferences','mobile/lib/features/profile/presentation/notification_preferences_screen.dart',
  'Account-scoped notification toggle/quiet-hours form has no entity detail identifier or deleted-detail navigation. Specific B58 and R81 own preference load/save; generic deleted-entity UX25 association does not apply. Auth/load/save states remain required.',[5,58,76,78,81]],
 ['UX-28','P2-08','08_Case_Discussion','mobile/lib/features/rescue/presentation/rescue_comment_screen.dart',
  'UX28 trigger is filtered adoption discovery, while this owner is case discussion/comments (B58/R78). No adoption filter or discovery query exists here. Keep generic mapping with a verified exception; empty comments and upload/send states remain required.',[5,58,78,88,89]],
];
function applyDisposition(r,s) {
  const archive=read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9/srs-all-owners.json');
  const a=archive.find(x=>x.sheet===s[2]);assert(a);
  const workbook=ref(a.workbook);assert.equal(workbook.sha256,a.sha256);
  r.status='NOT_APPLICABLE_VERIFIED';r.reason=s[4];
  r.disposition={state_id:r.state_id,family_id:r.family_id,decision:r.status,
    basis:'Specific owner and route contract take precedence over contradictory generic coverage; original identity and SRS remain unchanged.',
    reason:s[4],srs:{workbook,sheet:a.sheet,excerpts:a.rows.filter(x=>s[5].includes(x.row))},
    route:ref('mobile/lib/app/router/app_router.dart'),source:ref(s[3]),reviewer:'SELF_CHECK',
    limits:'Only this state-owner pair; not a blanket exemption from other owner states.'};
}
export function assemble(inspect=false) {
  const source=inventory(), fp=fingerprint(source);
  const runs=fs.readdirSync(path.join(ROOT,OUT)).filter(n=>/^fresh-\d+-r23\.result\.json$/.test(n))
    .filter(n=>!['fresh-32-r23.result.json','fresh-41-r23.result.json'].includes(n))
    .filter(n=>read(`${OUT}/${n}`).exit_code===0).map(n=>execution(n.replace('.result.json','')));
  const full=inspect?{passed:runs.flatMap(r=>r.passed)}:execution('full-lint-final-r23');
  const captures=[];
  for(const name of fs.readdirSync(path.join(ROOT,OUT)).filter(n=>/^fresh-\d+-r23\.result\.json$/.test(n))) {
    // Failed first captures stay immutable history, never accepted evidence.
    if(read(`${OUT}/${name}`).exit_code!==0)continue;
    if(['fresh-32-r23.result.json','fresh-41-r23.result.json'].includes(name))continue;
    const run=execution(name.replace('.result.json',''));
    const folder=`${OUT}/${name.replace('.result.json','')}`;
    if(!fs.existsSync(path.join(ROOT,folder)))continue;
    for(const file of fs.readdirSync(path.join(ROOT,folder)).filter(n=>n.endsWith('.json'))) {
      const p=`${folder}/${file}`,c=read(p),test=run.passed.find(t=>t.name===c.test);assert(test,`${p}: missing execution`);
      const png=ref(p.replace(/\.json$/,'.png'));assert.equal(c.bytes,png.bytes);
      captures.push({id:c.id,test:c.test,source:test.source,source_fingerprint:fp,width:c.width,height:c.height,
        strategy:c.capture_strategy,exit_code:run.exit_code,png,json:ref(p),semantics:ref(p.replace(/\.json$/,'.semantics.txt')),receipt:run.receipt});
    }
  }
  assert(captures.length>0,'Fresh captures required');
  const original=prior(), original_identity=original.rows.map(identity);
  const findProof=(names,outcome)=>{
    const tests=full.passed.filter(t=>names.includes(t.name));
    const cs=captures.filter(c=>tests.some(t=>t.name===c.test&&t.source===c.source));
    assert(tests.length,`Missing full test: ${names}`);assert(cs.length,`Missing fresh capture: ${names}`);
    return {source_fingerprint:fp,execution:'PASS',outcome,tests,captures:cs};
  };
  const missing=[];
  for(const r of original.rows) {
    const s=dispositions.find(s=>s[0]===r.state_id&&s[1]===r.family_id);
    if(s)applyDisposition(r,s);
    if(r.status==='NOT_APPLICABLE_VERIFIED') {
      // Keep the original disposition and pins as history; independently
      // bind its unchanged applicability rationale to the current owner.
      r.historical_disposition=structuredClone(r.disposition);
      r.disposition={...r.disposition,source:ref(r.disposition.source.path),route:ref(r.disposition.route.path),
        current_equivalence:'Re-read current owner and specific SRS; additions are local restore/loading or existing pet API, not map/GPS/network-onboarding boundaries. Historical disposition retained separately.'};
      continue;
    }
    const rep=replacement.find(s=>s[0]===r.state_id&&s[1]===r.family_id);
    let names=[];
    if(rep) names=full.passed.filter(t=>t.name.startsWith(rep[2])).map(t=>t.name);
    else {
      names=[...(r.proof?.test_names??[])];
      if(r.proof?.test_name && !r.proof.test_name.includes('$'))names.push(r.proof.test_name);
      for(const e of r.evidence.filter(p=>p.path.endsWith('.json')&&!p.path.endsWith('.result.json'))) {
        const c=read(e.path);if(c.test)names.push(c.test);
      }
    }
    names=[...new Set(names)];
    try {
      r.current_proof=findProof(names,r.proof?.outcome??r.reason);
      r.historical_status=r.status;r.status='TESTED';r.reason=r.current_proof.outcome;
    } catch(e) {missing.push({id:identity(r),reason:e.message});}
  }
  const references=read('output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/application-review-r7/reference-execution-manifest.json').rows;
  for(const r of references)try{r.current_proof=findProof([r.test_name],r.expected);}catch(e){missing.push({id:r.id,reason:e.message});}
  if(missing.length){console.log(JSON.stringify({assembly:'INCOMPLETE',missing,captures:captures.length},null,2));return;}
  if(inspect){console.log(JSON.stringify({assembly:'CAPTURE_MAPPING_ONLY_NOT_ACCEPTANCE',captures:captures.length,rows:original.rows.length,references:references.length}));return;}
  const additional={
    C03:findProof(full.passed.filter(t=>t.name.startsWith('D116 R9 ST-22 P2-04 success CTA')).map(t=>t.name),'Actual status success actions reach real Case Detail or Rescue Home, same case version and closed-comment state.'),
    C04:findProof(full.passed.filter(t=>t.name.startsWith('D116 R23 C04')).map(t=>t.name),'Actual Edit failure preserves input, retry updates the same record once and renders its changed calendar card with IME at three text scales.'),
    C05:findProof(full.passed.filter(t=>t.name.startsWith('D116 C05 actual Rescue nav')).map(t=>t.name),'Actual Rescue Home navigation remains at physical bottom; glyph line metrics equal full text and all five semantic targets remain reachable at three text scales.'),
  };
  const lcov=raw('mobile/coverage/lcov.info').split(/\r?\n/).filter(l=>l.startsWith('DA:'));
  const hit=lcov.filter(l=>Number(l.split(',')[1])>0).length;
  const d={day:116,review:'SELF_CHECK',native:'NOT_RUN',next_day_started:false,source_fingerprint:fp,original_identity,
    rows:original.rows,references,additional,full,
    quality:{full,...Object.fromEntries(['analyze','build','node'].map(k=>{
      const name={analyze:'analyze-lint-final-r23',build:'build-current-r23',node:'node-current-r23'}[k];
      const r=read(`${OUT}/${name}.result.json`);return[k,{exit_code:r.exit_code,receipt:ref(`${OUT}/${name}.result.json`)}];
    })),coverage:{hit,total:lcov.length,percent:100*hit/lcov.length}},
    unresolved_harness:read(`${OUT}/closure-dispositions-final.json`).unresolved_harness,
    open_defects:read(`${OUT}/closure-dispositions-final.json`).open_defects,
    visual_review:read(`${OUT}/visual-review-final.json`)};
  write('acceptance-candidate.json',d);write('source-final.json',{source_fingerprint:fp,files:source});
  console.log(JSON.stringify({assembly:'CANDIDATE_NOT_ACCEPTED',captures:captures.length,rows:d.rows.length,full:full.passed.length}));
}
if(process.argv[2]==='assemble')assemble();
if(process.argv[2]==='inspect')assemble(true);
