import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {parseExecution,validateCoverage} from '../day117/reconcile.mjs';
import {checkTests as checkMainTests,imageSize} from '../day118/validate.mjs';
import {OUT,FAMILIES,write} from './baseline.mjs';

export const VIEWPORTS=[[360,800],[390,844],[430,932]];
export const PROD='mobile/lib/features/pets/presentation/pet_detail_screen.dart';
export const OWNERS={
  'DT-01':PROD,
  'DT-03':'mobile/lib/features/adoption/presentation/my_adoption_requests_screen.dart',
  'DT-04':'mobile/lib/features/rescue/presentation/rescue_home_screen.dart',
  'DT-05':'mobile/lib/features/rescue/presentation/rescue_home_screen.dart'};
export const RISKS={
  'DT-01':['long identity safe bottom and edit return'],
  'DT-03':['dynamic requests status copy and last CTA'],
  'DT-04':['five cases collapse and detail back context'],
  'DT-05':['long selected card detail back filter and close','deleted detail returns selected context']};
export function expectedTests(){return VIEWPORTS.flatMap(([w,h])=>[
  ...FAMILIES.map(f=>`D119 ${f}-${w}x${h} adaptive detail safe-area and golden`),
  ...Object.entries(RISKS).flatMap(([f,terms])=>terms.map(t=>`D119 ${f}-${w}x${h} ${t}`))]);}
export function checkTests(tests){
  assert.equal(tests.length,27);assert.equal(tests.filter(t=>t.skipped).length,0);
  assert.deepEqual(tests.map(t=>t.name).sort(),expectedTests().sort());
  assert(tests.every(t=>t.source==='mobile/test/visual/day119_detail_responsive_test.dart'));
}
export function allowed(p){return p===PROD||[
  'mobile/test/test_support/day119_detail_support.dart',
  'mobile/test/visual/day119_detail_responsive_test.dart'].includes(p)||
  /^mobile\/test\/visual\/goldens\/day119\/DT-(01|03|04|05)-(360x800|390x844|430x932)\.png$/.test(p);}
export function checkDelta(before,after){
  const map=new Map(after.map(p=>[p.path,p])),old=new Map(before.map(p=>[p.path,p]));
  for(const p of before)assert(map.has(p.path),`Removed source ${p.path}`);
  const delta=after.filter(p=>p.sha256!==old.get(p.path)?.sha256);
  for(const p of delta)assert(allowed(p.path),`Unexpected delta ${p.path}`);
  assert.equal(delta.filter(p=>p.path.startsWith('mobile/lib/')).length,1);
  assert.equal(delta.filter(p=>p.path.endsWith('.png')).length,12);
  assert.equal(delta.length,15);
  return delta;
}
export function checkRows(rows){
  assert.equal(rows.length,12);assert.equal(new Set(rows.map(r=>r.id)).size,12);
  for(const f of FAMILIES)for(const [w,h]of VIEWPORTS){
    const r=rows.find(r=>r.id===`${f}-${w}x${h}`);assert(r);
    assert.equal(r.family,f);assert.equal(r.width,w);assert.equal(r.height,h);
    assert.equal(r.verdict,'PASS');assert.equal(r.top_safe_area,24);assert.equal(r.bottom_safe_area,34);
    for(const k of ['source','test','receipt','screenshot','semantics','metadata','golden'])assert(r[k]);
  }
}
export function verifySources(){
  const b=read(`${OUT}/baseline.json`),s=read(`${OUT}/source-final.json`),now=inventory();
  assert.equal(fingerprint(now),s.fingerprint);s.files.forEach(verifyArtifact);
  const delta=checkDelta(b.files,now);
  b.snapshots.forEach(s=>verifyArtifact(s.snapshot));
  for(const p of b.historical_publication){const saved=b.snapshots.find(s=>s.original.path===p.path);if(saved){assert.equal(saved.original.sha256,p.sha256);verifyArtifact(saved.snapshot);}else verifyArtifact(p);}
  return{baseline:b,source:s,delta};
}
export function command(name){
  const p=`${OUT}/${name}.result.json`,r=read(p);assert.equal(r.exit_code,0,name);
  assert(Date.parse(r.finished_at)>=Date.parse(r.started_at));assert(fs.statSync(r.stdout).size>0);
  return{receipt:r,pin:ref(p),stdout:fs.readFileSync(r.stdout,'utf8')};
}
function capture(id,compare,tests){
  const base=`${OUT}/final-accepted-layout/${id}`,m=read(base+'.json');
  assert.equal(m.id,id);assert.equal(m.kind,'WIDGET_API_MAP_CLOCK_DOUBLES_NOT_NATIVE');
  assert(Date.parse(m.at)>=Date.parse(compare.receipt.started_at)&&Date.parse(m.at)<=Date.parse(compare.receipt.finished_at));
  assert(tests.some(t=>t.name===m.test&&!t.skipped));
  assert.deepEqual(imageSize(base+'.png'),[m.width,m.height]);
  assert.equal(m.top_safe_area,24);assert.equal(m.bottom_safe_area,34);
  assert(fs.readFileSync(path.join(ROOT,base+'.semantics.txt'),'utf8').length>50);
  return{metadata:ref(base+'.json'),screenshot:ref(base+'.png'),semantics:ref(base+'.semantics.txt'),...m};
}
export function checkVisual(v){
  assert.equal(v.decision,'PASS');assert.equal(v.kind,'SELF_CHECK');
  assert.deepEqual(v.families,FAMILIES);assert.equal(v.originals,36);assert.equal(v.resized,false);
  assert.equal(v.artifacts.filter(p=>/final-accepted-layout\/.*\.png$/.test(p.path)).length,36);
  v.artifacts.forEach(verifyArtifact);
}
if(process.argv[2]==='freeze119'){
  const files=inventory();checkDelta(read(`${OUT}/baseline.json`).files,files);
  write('source-final.json',{at:new Date().toISOString(),files,fingerprint:fingerprint(files)});
  console.log(JSON.stringify({source:files.length,fingerprint:fingerprint(files)}));
}
if(process.argv[2]==='accept119'){
  const {baseline,source,delta}=verifySources();
  const compare=command('responsive-final-r1');assert(!compare.receipt.command.includes('--update-goldens'));
  const combined=parseExecution(compare.receipt,compare.stdout);assert.equal(combined.length,99);
  const tests=combined.filter(t=>t.name.startsWith('D119 '));checkTests(tests);
  checkMainTests(combined.filter(t=>t.name.startsWith('D118 ')));
  assert(Date.parse(source.at)<=Date.parse(compare.receipt.started_at));
  const full=command('full-coverage-r1'),all=parseExecution(full.receipt,full.stdout);
  const skips=all.filter(t=>t.skipped);assert.equal(skips.length,1);
  assert.equal(skips[0].name,'production logout revokes refresh and access tokens across sessions');
  for(const t of combined)assert(all.some(a=>a.source===t.source&&a.name===t.name&&!a.skipped));
  const states=validateCoverage(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261019-r23/acceptance-candidate.json'),all);
  const analyze=command('analyze-r2'),build=command('build-debug-r1');
  assert(analyze.stdout.includes('No issues found!'));assert(build.stdout.includes('Built'));
  command('harness-r1');
  const rows=FAMILIES.flatMap(family=>VIEWPORTS.map(([width,height])=>{
    const id=`${family}-${width}x${height}`,c=capture(id+'-top',compare,tests);
    assert.equal(c.width,width);assert.equal(c.height,height);
    return{id,family,width,height,top_safe_area:24,bottom_safe_area:34,verdict:'PASS',source:ref(OWNERS[family]),test:c.test,receipt:compare.pin,screenshot:c.screenshot,metadata:c.metadata,semantics:c.semantics,golden:ref(`mobile/test/visual/goldens/day119/${id}.png`)};
  }));checkRows(rows);
  const riskIds=VIEWPORTS.flatMap(([w,h])=>[
    ...FAMILIES.map(f=>`${f}-${w}x${h}-end`),`DT-01-${w}x${h}-long-end`,
    `DT-03-${w}x${h}-dynamic-end`,`DT-04-${w}x${h}-recollapsed`,`DT-05-${w}x${h}-long-selected`]);
  const captures=riskIds.map(id=>capture(id,compare,tests));assert.equal(captures.length,24);
  const red=read(`${OUT}/pet-oracle-r1.result.json`);assert.equal(red.exit_code,1);
  const redLog=fs.readFileSync(red.stdout,'utf8');assert(redLog.includes('Pet detail return CTA must remain above home indicator'));
  assert(redLog.includes('768.0'));assert(redLog.includes('766.0'));
  const green=command('pet-safe-green-r1');assert.equal(parseExecution(green.receipt,green.stdout).length,3);
  const coverage=fs.readFileSync(path.join(ROOT,OUT,'lcov-final.info'),'utf8').split(/\r?\n/);
  const hit=coverage.filter(l=>/^DA:\d+,[1-9]\d*$/.test(l)).length,total=coverage.filter(l=>l.startsWith('DA:')).length;assert(hit/total>=.8);
  checkVisual(read(`${OUT}/visual-review.json`));
  const clean=read(`${OUT}/cleanup-observation.json`);assert.equal(clean.decision,'PASS');assert.equal(clean.owned_processes.length,0);
  assert(Date.parse(clean.at)>=Date.parse(build.receipt.finished_at));
  assert.equal(read(`${OUT}/secret-scan.json`).decision,'PASS');
  write('responsive-matrix.json',{day:119,source_fingerprint:source.fingerprint,rows,risk_tests:tests.filter(t=>!t.name.includes('adaptive detail')),additional_captures:captures,combined_families:21,combined_tests:99,state_retest:states,kind:'WIDGET_API_MAP_CLOCK_DOUBLES_NOT_NATIVE'});
  write('acceptance-validation.json',{day:119,decision:'PASS',at:new Date().toISOString(),families:4,combined_families:21,viewports:3,default_rows:12,targeted_passed:27,combined_targeted_passed:99,full_passed:all.length-1,existing_skip:skips,coverage:{hit,total,percent:100*hit/total},state_retest:states,analyze:analyze.pin,build:build.pin,apk:ref(`${OUT}/app-debug-final.apk`),full:full.pin,compare:compare.pin,red:ref(`${OUT}/pet-oracle-r1.result.json`),green:green.pin,source_fingerprint:source.fingerprint,review:'SELF_CHECK',native:'NOT_RUN',open_defects_in_scope:0,next_day_started:false});
  write('provenance-validation.json',{decision:'PASS',at:new Date().toISOString(),source_fingerprint:source.fingerprint,source_files:source.files.length,delta,protected_unchanged:true,historical_pins:baseline.historical_publication.length,snapshots:baseline.snapshots.length});
  write('cleanup-validation.json',{decision:'PASS',at:new Date().toISOString(),observation:ref(`${OUT}/cleanup-observation.json`)});
  console.log(JSON.stringify({decision:'PASS',rows:12,tests:27,combined:99,full:all.length-1,coverage:100*hit/total,delta:delta.length}));
}
