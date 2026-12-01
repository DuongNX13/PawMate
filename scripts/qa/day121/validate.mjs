import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {parseExecution} from '../day117/reconcile.mjs';
import {OUT,FAMILIES,write} from './baseline.mjs';

export const PROD=['mobile/lib/core/widgets/pawmate_adaptive.dart','mobile/lib/features/vets/presentation/vet_map_screen.dart'];
export const TESTS=['mobile/test/visual/day121_stress_platform_test.dart','mobile/test/visual/day121_adaptive_stress_test.dart'];
export const PLATFORMS=['android','iOS'];
export const PHASE={Onboarding:'ime',PetEdit:'ime',VetMap:'offline',Notifications:'recovery',RescueExpanded:'last',RescueSelected:'selected',ShelterChat:'ime',MyRequests:'last'};
export const testName=(f,p)=>`D121 ${f}-${p} text2 stress and interaction`;
export function checkRows(rows){
 assert.equal(rows.length,16);assert.equal(new Set(rows.map(r=>r.id)).size,16);
 for(const f of FAMILIES)for(const p of PLATFORMS){
  const r=rows.find(r=>r.id===`${f}-${p}`);assert(r);assert.equal(r.family,f);assert.equal(r.platform,p);
  assert.equal(r.text_scale,2);assert.deepEqual(r.viewport,f==='ShelterChat'?[360,800]:[320,568]);
  assert(['PASS','BLOCKED'].includes(r.verdict));assert.equal(r.proof,'WIDGET_NOT_NATIVE');
  if(r.verdict==='PASS'){assert.equal(r.test,testName(f,p));assert(r.receipt&&r.golden&&r.capture&&r.semantics);}
  else {assert(r.blocker&&r.first_failure);}
 }
 return{passed_variants:rows.filter(r=>r.verdict==='PASS').length,
  passed_families:FAMILIES.filter(f=>rows.filter(r=>r.family===f).every(r=>r.verdict==='PASS')).length};
}
export function requireAcceptance(candidate){
 const c=checkRows(candidate.rows);assert.equal(c.passed_variants,16);assert.equal(c.passed_families,8);
 assert.equal(candidate.adaptive_passed,10);assert.equal(candidate.golden_count,24);
 assert.equal(candidate.full_regression_exclusions.length,0);assert.equal(candidate.open_blockers.length,0);
 assert.equal(candidate.native_claim,false);assert.equal(candidate.provenance,'PASS');assert.equal(candidate.cleanup,'PASS');
 return true;
}
export function checkDelta(before,after){
 const old=new Map(before.map(r=>[r.path,r.sha256]));
 const now=new Map(after.map(r=>[r.path,r.sha256]));
 for(const r of before)assert(now.has(r.path),`Deleted input ${r.path}`);
 const delta=after.filter(r=>old.get(r.path)!==r.sha256);
 for(const r of delta)assert(PROD.includes(r.path)||TESTS.includes(r.path)||/^mobile\/test\/visual\/goldens\/day121\/[A-Za-z]+-(android|iOS)(-(date|dialog|sheet|time))?\.png$/.test(r.path),`Unapproved input ${r.path}`);
 assert.deepEqual(delta.filter(r=>r.path.startsWith('mobile/lib/')).map(r=>r.path).sort(),[...PROD].sort());
 assert.equal(delta.filter(r=>r.path.includes('/goldens/day121/')).length,22);
 return delta;
}
function command(name){
 const r=read(`${OUT}/${name}.result.json`);assert.equal(r.exit_code,0,name);
 assert(Date.parse(r.finished_at)>=Date.parse(r.started_at));
 return{receipt:r,pin:ref(`${OUT}/${name}.result.json`),stdout:fs.readFileSync(r.stdout,'utf8')};
}
function capture(id,receipt,test,fp){
 const b=`${OUT}/closure-captures/${id}`,m=read(b+'.json');
 assert.equal(m.id,id);assert.equal(m.test,test);assert.equal(m.text_scale,2);
 assert.equal(m.proof,'WIDGET_PLATFORM_SIMULATION_WITH_STATE_DOUBLES_NOT_NATIVE');
 assert.equal(m.source_fingerprint,fp);
 assert(Date.parse(m.at)>=Date.parse(receipt.started_at)&&Date.parse(m.at)<=Date.parse(receipt.finished_at));
 const sem=fs.readFileSync(path.join(ROOT,b+'.semantics.txt'),'utf8');assert(sem.length>50);
 return{metadata:ref(b+'.json'),screenshot:ref(b+'.png'),semantics:ref(b+'.semantics.txt')};
}
if(process.argv[2]==='partial121'){
 const baseline=read(`${OUT}/baseline.json`);verifyArtifact(baseline.dependency);
 baseline.snapshots.forEach(r=>verifyArtifact(r.snapshot));
 for(const r of baseline.historical_publication){
  const saved=baseline.snapshots.find(s=>s.original.path===r.path);
  if(saved){assert.equal(saved.original.sha256,r.sha256);verifyArtifact(saved.snapshot);}else verifyArtifact(r);
 }
 const files=inventory(),delta=checkDelta(baseline.files,files),fp=fingerprint(files);
 const focused=command('closure-focused'),focusedTests=parseExecution(focused.receipt,focused.stdout);
 const stress=focusedTests.filter(t=>t.name.startsWith('D121 ')&&!t.name.startsWith('D121 adaptive'));
 const adaptive=focusedTests.filter(t=>t.name.startsWith('D121 adaptive'));
 assert.equal(stress.length,14);assert.equal(adaptive.length,10);assert(focusedTests.every(t=>!t.skipped));
 for(const p of PLATFORMS)for(const k of ['back','dialog','sheet','date','time'])assert(adaptive.some(t=>t.name===`D121 adaptive ${p} ${k} text2 cancellation value and semantics`));
 const captureRun=focused;
 const rows=FAMILIES.flatMap(f=>PLATFORMS.map(p=>{
  const base={id:`${f}-${p}`,family:f,platform:p,viewport:f==='ShelterChat'?[360,800]:[320,568],text_scale:2,proof:'WIDGET_NOT_NATIVE'};
  if(f==='Onboarding')return{...base,verdict:'BLOCKED',blocker:'D121-B01',first_failure:ref(`${OUT}/stress-target-diagnostic.result.json`)};
  const name=testName(f,p);assert(stress.some(t=>t.name===name));const cap=capture(`${f}-${p}-${PHASE[f]}`,captureRun.receipt,name,fp);
  return{...base,verdict:'PASS',test:name,receipt:focused.pin,golden:ref(`mobile/test/visual/goldens/day121/${f}-${p}.png`),capture:cap.screenshot,semantics:cap.semantics,metadata:cap.metadata};
 }));
 const counts=checkRows(rows),reg=command('serial-regression-known-excluded'),regTests=parseExecution(reg.receipt,reg.stdout);
 const skips=regTests.filter(t=>t.skipped);assert.equal(skips.length,1);assert.equal(skips[0].name,'production logout revokes refresh and access tokens across sessions');
 assert(reg.receipt.command.includes('^(?!D121 Onboarding)'));
 const analyze=command('closure-analyze'),build=command('serial-build'),harness=command('validator-tests-final');
 const png=fs.readdirSync(path.join(ROOT,OUT,'closure-captures')).filter(p=>p.endsWith('.png'));assert.equal(png.length,52);
 const source={at:new Date().toISOString(),files,fingerprint:fp,delta};write('source-current.json',source);
 const cleanup=read(`${OUT}/cleanup-observation.json`);assert.equal(cleanup.decision,'PASS');assert.deepEqual(cleanup.owned_active_writers,[]);
 const candidate={day:121,decision:'BLOCKED',at:new Date().toISOString(),source_fingerprint:fp,rows,...counts,
  adaptive_passed:10,golden_count:22,open_blockers:['D121-B01','D121-B02'],full_regression_exclusions:PLATFORMS.map(p=>testName('Onboarding',p)),
  quality:{regression_passed:regTests.filter(t=>!t.skipped).length,existing_skips:skips,regression:reg.pin,analyze:analyze.pin,build:build.pin,harness:harness.pin,coverage:ref(`${OUT}/coverage-summary.json`)},
  provenance:'PASS',cleanup:'PASS',native_claim:false,next_day_started:false,
  visual:{kind:'SELF_CHECK',originals:52,boards:13,resized:false,review:ref('docs/qa/day121/DAY121_PROGRESS_20261019.md')},
  production_debug_apk:ref(`${OUT}/production-debug.apk`)};
 assert.throws(()=>requireAcceptance(candidate),'A partial row set must never become PASS');
 write('acceptance-validation.json',{decision:'BLOCKED',...counts,expected_variants:16,expected_families:8,adaptive:10,blockers:candidate.open_blockers,counts_scope:'Automated behavioral checks only; visual navigation wrapping remains open',all_pass:false});
 write('provenance-validation.json',{decision:'PASS',source_fingerprint:fp,delta,historical_pins:baseline.historical_publication.length,preimages:baseline.snapshots.length,scope:'Only two production files; nav/shield/router/flags/API/backend/lock/SRS and old goldens unchanged'});
 write('cleanup-validation.json',{decision:'PASS',observation:ref(`${OUT}/cleanup-observation.json`),native_devices_touched:false,external_writes:0});
 write('partial-manifest.json',candidate);
 console.log(JSON.stringify({decision:candidate.decision,...counts,adaptive:10,regression:candidate.quality.regression_passed,source:files.length,fingerprint:fp}));
}
