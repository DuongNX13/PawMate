import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {parseExecution,validateCoverage} from '../day117/reconcile.mjs';
import {checkTests as mainTests,imageSize} from '../day118/validate.mjs';
import {checkTests as detailTests} from '../day119/validate.mjs';
import {OUT,FAMILIES,write} from './baseline.mjs';
import {VIEWPORTS,IME,auditPolicies} from './contract.mjs';

export const PROD='mobile/lib/features/pets/presentation/create_pet_screen.dart';
export const TEST='mobile/test/visual/day120_support_scaling_test.dart';
const fixtures=['day102_report_review','day103_location_picker','day24_vet_detail_review','day27_health_timeline_event','day28_reminder_notification','day45_rescue_comment','day46_rescue_status_discussion','day54_adoption','day55_adoption_request_chat','day60_health_preferences','day61_profile_privacy','day91_pet_detail_edit','phase1_entry','phase1_pet','phase1_register_otp','ui_v031_rescue_create'];
export const LEGACY=[...['320x568','360x844','390x844','412x915','430x932'].map(s=>`mobile/test/visual/goldens/day18/p1-06-pet-form-${s}.png`),...['360x800','390x844','430x932'].map(s=>`mobile/test/visual/goldens/day91/dt-02-pet-edit-${s}.png`)];
export function expectedTests(){return VIEWPORTS.flatMap(([w,h])=>[
 `D120 species padded edge selects cat at ${w}x${h}`,
 ...FAMILIES.map(f=>`D120 ${f}-${w}x${h} composition safe-area targets and golden`),
 ...IME.map(f=>`D120 ${f}-${w}x${h} IME scroll retains draft and reachable CTA`)]);}
export function checkTests(t){
 assert.equal(t.length,72);assert.deepEqual(t.map(x=>x.name).sort(),expectedTests().sort());
 assert(t.every(x=>!x.skipped&&x.source===TEST));
}
export function allowed(p){return p===PROD||p===TEST||p==='mobile/test/test_support/day120_privacy_fixture.dart'||
 p==='mobile/test/features/rescue/day102_report_review_test.dart'||fixtures.some(f=>p===`mobile/test/visual/${f}_golden_test.dart`)||
 LEGACY.includes(p)||/^mobile\/test\/visual\/goldens\/day120\/(P[12]-\d\d|DT-\d\d)-(360x800|430x932)\.png$/.test(p);}
export function checkDelta(before,after){
 const old=new Map(before.map(x=>[x.path,x.sha256])),now=new Map(after.map(x=>[x.path,x.sha256]));
 for(const p of before)assert(now.has(p.path),`Removed source ${p.path}`);
 const delta=after.filter(x=>x.sha256!==old.get(x.path));
 for(const p of delta)assert(allowed(p.path),`Unapproved delta ${p.path}`);
 assert.deepEqual(delta.filter(x=>x.path.startsWith('mobile/lib/')).map(x=>x.path),[PROD]);
 assert.equal(delta.filter(x=>x.path.includes('/goldens/day120/')).length,42);
 assert.deepEqual(delta.filter(x=>LEGACY.includes(x.path)).map(x=>x.path).sort(),[...LEGACY].sort());
 assert.equal(delta.filter(x=>x.path.endsWith('.dart')).length,20);assert.equal(delta.length,70);
 return delta;
}
export function checkRows(rows){
 assert.equal(rows.length,42);assert.equal(new Set(rows.map(x=>x.id)).size,42);
 for(const f of FAMILIES)for(const [w,h]of VIEWPORTS){
  const r=rows.find(x=>x.id===`${f}-${w}x${h}`);assert(r);assert.equal(r.family,f);
  assert.equal(r.width,w);assert.equal(r.height,h);assert.equal(r.verdict,'PASS');
  assert.equal(r.top_safe_area,24);assert.equal(r.bottom_safe_area,34);
  for(const field of ['source','policy','test','receipt','top','end','golden'])assert(r[field]);
  assert.equal(Boolean(r.ime),IME.includes(f));
 }
}
export function command(name){
 const p=`${OUT}/${name}.result.json`,r=read(p);assert.equal(r.exit_code,0,name);
 assert(Date.parse(r.finished_at)>=Date.parse(r.started_at));assert(fs.statSync(r.stdout).size>0);
 return{receipt:r,pin:ref(p),stdout:fs.readFileSync(r.stdout,'utf8')};
}
export function verifySources(){
 const b=read(`${OUT}/baseline.json`),s=read(`${OUT}/source-final.json`),now=inventory();
 assert.equal(fingerprint(now),s.fingerprint);s.files.forEach(verifyArtifact);
 const delta=checkDelta(b.files,now);b.snapshots.forEach(s=>verifyArtifact(s.snapshot));
 for(const p of b.historical_publication){const saved=b.snapshots.find(s=>s.original.path===p.path);if(saved){assert.equal(saved.original.sha256,p.sha256);verifyArtifact(saved.snapshot);}else verifyArtifact(p);}
 const saved=b.snapshots.find(x=>x.original.path===PROD);
 const before=fs.readFileSync(path.join(ROOT,saved.snapshot.path),'utf8').replaceAll('\r\n','\n');
 const after=fs.readFileSync(path.join(ROOT,PROD),'utf8').replaceAll('\r\n','\n');
 const fixed=before.replace('tapTargetSize: MaterialTapTargetSize.shrinkWrap,','// Segment visuals may be 40dp, but each action must retain\n                // the 48dp padded hit/semantics target on both endpoints.\n                tapTargetSize: MaterialTapTargetSize.padded,');
 assert.notEqual(before,fixed);assert.equal(after,fixed,'Exact dirty preimage diff must be only tap target + comment');
 return{baseline:b,source:s,delta};
}
export function checkCapture(m,id,receipt,tests){
 assert.equal(m.id,id);assert.equal(m.kind,'WIDGET_API_MAP_CLOCK_DOUBLES_NOT_NATIVE');
 const match=/-(360x800|430x932)-(top|end|ime)$/.exec(id);assert(match);
 const [w,h]=match[1].split('x').map(Number);assert.equal(m.width,w);assert.equal(m.height,h);
 assert(Date.parse(m.at)>=Date.parse(receipt.started_at)&&Date.parse(m.at)<=Date.parse(receipt.finished_at));
 assert(tests.some(t=>t.name===m.test&&!t.skipped));assert.equal(m.top_safe_area,24);assert.equal(m.bottom_safe_area,34);
}
function capture(id,compare,tests){
 const base=`${OUT}/final-accepted-layout/${id}`,m=read(base+'.json');checkCapture(m,id,compare.receipt,tests);
 assert.deepEqual(imageSize(base+'.png'),[m.width,m.height]);
 assert(fs.readFileSync(path.join(ROOT,base+'.semantics.txt'),'utf8').length>50);
 return{...m,metadata:ref(base+'.json'),screenshot:ref(base+'.png'),semantics:ref(base+'.semantics.txt')};
}
export function checkVisual(v){
 assert.equal(v.decision,'PASS');assert.equal(v.kind,'SELF_CHECK');assert.deepEqual(v.families,FAMILIES);
 assert.equal(v.originals,112);assert.equal(v.resized,false);assert.equal(v.legacy_comparisons,8);
 v.artifacts.forEach(verifyArtifact);
}
if(process.argv[2]==='freeze120'){
 const b=read(`${OUT}/baseline.json`),files=inventory();const delta=checkDelta(b.files,files);
 const policies=auditPolicies();write('scaling-policy-audit.json',{at:new Date().toISOString(),families:21,policies,change_strategy:'Preserve proven existing per-surface constraints, media clamps and semantic type tokens. Fix only observed target defect. No unused/global scaling wrapper introduced.'});
 write('source-final.json',{at:new Date().toISOString(),files,fingerprint:fingerprint(files)});
 write('production-diff-proof.json',{before:b.snapshots.find(x=>x.original.path===PROD),after:ref(PROD),delta,description:'Single padded target correction; no business/navigation/API/flag changes.'});
 verifySources();console.log(JSON.stringify({source:files.length,delta:delta.length,fingerprint:fingerprint(files)}));
}
if(process.argv[2]==='accept120'){
 const {baseline,source,delta}=verifySources(),compare=command('responsive-final-r1');
 assert(!compare.receipt.command.includes('--update-goldens'));const allCompare=parseExecution(compare.receipt,compare.stdout);
 assert.equal(allCompare.length,171);const tests=allCompare.filter(t=>t.name.startsWith('D120 '));checkTests(tests);
 mainTests(allCompare.filter(t=>t.name.startsWith('D118 ')));detailTests(allCompare.filter(t=>t.name.startsWith('D119 ')));
 assert(Date.parse(source.at)<=Date.parse(compare.receipt.started_at));
 const full=command('full-coverage-final-r1'),all=parseExecution(full.receipt,full.stdout),skips=all.filter(t=>t.skipped);
 assert.equal(all.length,1493);assert.equal(skips.length,1);assert.equal(skips[0].name,'production logout revokes refresh and access tokens across sessions');
 for(const t of allCompare)assert(all.some(a=>a.name===t.name&&a.source===t.source&&!a.skipped));
 const states=validateCoverage(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261019-r23/acceptance-candidate.json'),all);
 const analyze=command('analyze-r2'),build=command('build-debug-r1');assert(analyze.stdout.includes('No issues found!'));assert(build.stdout.includes('Built'));
 command('harness-r1');const policies=auditPolicies();const rows=FAMILIES.flatMap(f=>VIEWPORTS.map(([width,height])=>{
  const id=`${f}-${width}x${height}`,top=capture(id+'-top',compare,tests),end=capture(id+'-end',compare,tests);
  return{id,family:f,width,height,top_safe_area:24,bottom_safe_area:34,verdict:'PASS',source:policies.find(p=>p.family===f).source,policy:policies.find(p=>p.family===f).policy,test:top.test,receipt:compare.pin,top,end,...(IME.includes(f)?{ime:capture(id+'-ime',compare,tests)}:{}),golden:ref(`mobile/test/visual/goldens/day120/${id}.png`)};
 }));checkRows(rows);
 const red=read(`${OUT}/pet-edge-counterfactual-red-r1.result.json`);assert.equal(red.exit_code,1);
 assert(fs.readFileSync(red.stdout,'utf8').includes('40.0'));const edge=command('pet-edge-green-r1');assert.equal(parseExecution(edge.receipt,edge.stdout).length,2);
 const lcov=fs.readFileSync(path.join(ROOT,OUT,'lcov-final.info'),'utf8').split(/\r?\n/),hit=lcov.filter(l=>/^DA:\d+,[1-9]\d*$/.test(l)).length,total=lcov.filter(l=>l.startsWith('DA:')).length;assert(hit/total>=.8);
 checkVisual(read(`${OUT}/visual-review.json`));
 const clean=read(`${OUT}/cleanup-observation.json`);assert.equal(clean.decision,'PASS');assert.equal(clean.owned_processes.length,0);assert(Date.parse(clean.at)>=Date.parse(build.receipt.finished_at));
 assert.equal(read(`${OUT}/secret-scan.json`).decision,'PASS');
 write('responsive-matrix.json',{day:120,kind:'WIDGET_API_MAP_CLOCK_DOUBLES_NOT_NATIVE',source_fingerprint:source.fingerprint,rows,ime_rows:28,edge_tests:2,state_retest:states});
 write('acceptance-validation.json',{day:120,decision:'PASS',at:new Date().toISOString(),source_fingerprint:source.fingerprint,families:21,default_rows:42,ime_rows:28,edge_tests:2,targeted_passed:72,combined_targeted_passed:171,full_passed:1492,existing_skip:skips,coverage:{hit,total,percent:100*hit/total},state_retest:states,compare:compare.pin,full:full.pin,analyze:analyze.pin,build:build.pin,apk:ref(`${OUT}/app-debug-final.apk`),red:ref(`${OUT}/pet-edge-counterfactual-red-r1.result.json`),green:edge.pin,review:'SELF_CHECK',native:'NOT_RUN',open_defects_in_scope:0,next_day_started:false});
 write('provenance-validation.json',{decision:'PASS',at:new Date().toISOString(),source_fingerprint:source.fingerprint,source_files:source.files.length,delta,protected_unchanged:true,historical_pins:baseline.historical_publication.length,snapshots:baseline.snapshots.length});
 write('cleanup-validation.json',{decision:'PASS',at:new Date().toISOString(),observation:ref(`${OUT}/cleanup-observation.json`)});
 console.log(JSON.stringify({decision:'PASS',rows:42,targeted:72,combined:171,full:1492,coverage:100*hit/total}));
}
