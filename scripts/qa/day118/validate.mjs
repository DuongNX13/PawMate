import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from '../day116/evidence.mjs';
import {parseExecution,validateCoverage} from '../day117/reconcile.mjs';
import {OUT,FAMILIES} from './baseline.mjs';

export const write=(name,data)=>fs.writeFileSync(path.join(ROOT,OUT,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
export const VIEWPORTS=[[360,800],[390,844],[430,932]];
export const OWNERS={
  'P1-05':'pets/presentation/pet_list_screen.dart','P1-07':'pets/presentation/pet_list_screen.dart',
  'P1-08':'vets/presentation/vet_map_screen.dart','P1-09':'vets/presentation/vet_list_screen.dart',
  'P1-10':'vets/presentation/vet_detail_screen.dart','P1-12':'health/presentation/health_timeline_screen.dart',
  'P1-14':'reminders/presentation/reminder_calendar_screen.dart','P1-15':'notifications/presentation/notification_center_screen.dart',
  'P1-16':'profile/presentation/profile_screen.dart','P2-01':'rescue/presentation/rescue_home_screen.dart',
  'P2-04':'rescue/presentation/rescue_case_detail_screen.dart','P2-05':'rescue/presentation/rescue_map_screen.dart',
  'P2-08':'rescue/presentation/rescue_comment_screen.dart','P2-09':'adoption/presentation/adoption_swipe_deck_screen.dart',
  'P2-10':'adoption/presentation/adoption_profile_screen.dart','P2-12':'adoption/presentation/shelter_chat_screen.dart',
  'P2-13':'health_hub/presentation/health_hub_screen.dart'};
const PROD=Object.values(OWNERS).filter(p=>/adoption_(profile|swipe_deck)_screen|vet_detail_screen/.test(p)).map(p=>'mobile/lib/features/'+p);
const FIXTURES=['phase1_pet','phase1_home_profile','day23_vet_finder','day24_vet_detail_review','day27_health_timeline_event','day28_reminder_notification','day54_adoption','day55_adoption_request_chat','day60_health_preferences','day44_rescue_map','day46_rescue_status_discussion','ui_v031_rescue_case_detail','ui_v031_rescue_live'].map(n=>`mobile/test/visual/${n}_golden_test.dart`);
export function allowed(p){return PROD.includes(p)||FIXTURES.includes(p)||p==='mobile/test/visual/day118_main_responsive_test.dart'||/^mobile\/test\/visual\/goldens\/day118\/P[12]-\d{2}-(360x800|390x844|430x932)\.png$/.test(p)||/^mobile\/test\/visual\/goldens\/day24\/p1-10-vet-detail-(320x568|360x844)\.png$/.test(p);}
export function checkDelta(before,after){
  const map=new Map(after.map(p=>[p.path,p]));
  for(const p of before)assert(map.has(p.path),`Removed protected source ${p.path}`);
  const old=new Map(before.map(p=>[p.path,p]));
  const changed=after.filter(p=>p.sha256!==old.get(p.path)?.sha256);
  for(const p of changed)assert(allowed(p.path),`Unexpected delta ${p.path}`);
  assert.equal(changed.filter(p=>p.path.startsWith('mobile/lib/')).length,3);
  return changed;
}
export function checkRows(rows){
  assert.equal(rows.length,51);assert.equal(new Set(rows.map(r=>r.id)).size,51);
  for(const family of FAMILIES)for(const [w,h]of VIEWPORTS){
    const r=rows.find(r=>r.id===`${family}-${w}x${h}`);assert(r,'Missing family viewport');
    assert.equal(r.family,family);assert.equal(r.width,w);assert.equal(r.height,h);
    assert.equal(r.verdict,'PASS');assert.equal(r.top_safe_area,24);assert.equal(r.bottom_safe_area,34);
    assert(r.screenshot&&r.golden&&r.semantics&&r.source&&r.test);
  }
}
export function checkTests(tests){
  assert.equal(tests.length,72);assert.equal(tests.filter(t=>t.skipped).length,0);
  assert.equal(new Set(tests.map(t=>t.name)).size,72);
  for(const f of FAMILIES)for(const [w,h]of VIEWPORTS)assert(tests.some(t=>t.name===`D118 ${f}-${w}x${h} adaptive safe-area and scroll proof`));
  for(const term of ['full metric label','photo actions avoid notch','dynamic long collection'])assert.equal(tests.filter(t=>t.name.includes(term)).length,3);
  for(const term of ['composer stays above keyboard','preserves photo composition'])assert.equal(tests.filter(t=>t.name.includes(term)).length,6);
}
export function imageSize(file){const b=fs.readFileSync(path.join(ROOT,file));assert.equal(b.subarray(1,4).toString(),'PNG');return[b.readUInt32BE(16),b.readUInt32BE(20)];}
export function verifySources(){
  const b=read(`${OUT}/baseline.json`),s=read(`${OUT}/source-final-r2.json`),now=inventory();
  assert.equal(fingerprint(now),s.fingerprint);s.files.forEach(verifyArtifact);
  const delta=checkDelta(b.files,now);
  for(const p of b.historical_publication){const saved=b.snapshots.find(x=>x.original.path===p.path);if(saved){assert.equal(saved.original.sha256,p.sha256);verifyArtifact(saved.snapshot);}else verifyArtifact(p);}
  b.snapshots.forEach(s=>verifyArtifact(s.snapshot));
  return{baseline:b,source:s,delta};
}
export function command(name){const p=`${OUT}/${name}.result.json`,r=read(p);assert.equal(r.exit_code,0,name);assert(fs.statSync(r.stdout).size>0);return{receipt:r,pin:ref(p),stdout:fs.readFileSync(r.stdout,'utf8')};}
if(process.argv[2]==='accept118'){
  const {baseline,source,delta}=verifySources();
  const compare=command('responsive-compare-r3');assert(!compare.receipt.command.includes('--update-goldens'));
  const tests=parseExecution(compare.receipt,compare.stdout);checkTests(tests);
  const full=command('full-coverage-r2'),all=parseExecution(full.receipt,full.stdout);
  const skips=all.filter(t=>t.skipped);assert.equal(skips.length,1);assert.equal(skips[0].name,'production logout revokes refresh and access tokens across sessions');
  const states=validateCoverage(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261019-r23/acceptance-candidate.json'),all);
  for(const t of tests)assert(all.some(x=>!x.skipped&&x.name===t.name&&x.source===t.source));
  const analyze=command('analyze-r2'),build=command('build-debug-r1');assert(analyze.stdout.includes('No issues found!'));assert(build.stdout.includes('Built'));
  command('harness-r2');
  const rows=FAMILIES.flatMap(family=>VIEWPORTS.map(([w,h])=>{
    const id=`${family}-${w}x${h}`,base=`${OUT}/final-accepted-layout/${id}-top`,m=read(base+'.json');
    assert.deepEqual(imageSize(base+'.png'),[w,h]);assert.equal(m.id,id+'-top');assert.equal(m.width,w);assert.equal(m.height,h);
    assert(Date.parse(m.at)>=Date.parse(compare.receipt.started_at)&&Date.parse(m.at)<=Date.parse(compare.receipt.finished_at));
    const test=tests.find(t=>t.name===m.test);assert(test);
    return{id,family,width:w,height:h,top_safe_area:m.top_safe_area,bottom_safe_area:m.bottom_safe_area,verdict:'PASS',
      source:ref('mobile/lib/features/'+OWNERS[family]),test:test.name,receipt:compare.pin,screenshot:ref(base+'.png'),semantics:ref(base+'.semantics.txt'),metadata:ref(base+'.json'),golden:ref(`mobile/test/visual/goldens/day118/${id}.png`)};
  }));checkRows(rows);
  const coverage=fs.readFileSync(path.join(ROOT,OUT,'lcov-final.info'),'utf8');
  const hit=coverage.split(/\r?\n/).filter(l=>/^DA:\d+,[1-9]\d*$/.test(l)).length,total=coverage.split(/\r?\n/).filter(l=>l.startsWith('DA:')).length;
  assert(hit/total>=.8);
  const visual=read(`${OUT}/visual-review.json`);assert.equal(visual.decision,'PASS');assert.deepEqual(visual.families,FAMILIES);assert.equal(visual.kind,'SELF_CHECK');visual.artifacts.forEach(verifyArtifact);
  const cleanup=read(`${OUT}/cleanup-observation.json`);assert.equal(cleanup.decision,'PASS');assert.equal(cleanup.owned_processes.length,0);assert(Date.parse(cleanup.at)>=Date.parse(build.receipt.finished_at));
  write('responsive-matrix.json',{day:118,source_fingerprint:source.fingerprint,rows,risk_tests:tests.filter(t=>!t.name.includes('adaptive safe-area')),state_retest:states,kind:'WIDGET_API_MAP_CLOCK_DOUBLES_NOT_NATIVE'});
  write('acceptance-validation.json',{day:118,decision:'PASS',at:new Date().toISOString(),families:17,viewports:3,default_rows:51,targeted_passed:72,full_passed:all.length-1,existing_skip:skips,coverage:{hit,total,percent:100*hit/total},state_retest:states,analyze:analyze.pin,build:build.pin,apk:ref(`${OUT}/app-debug-final.apk`),full:full.pin,compare:compare.pin,source_fingerprint:source.fingerprint,review:'SELF_CHECK',native:'NOT_RUN',next_day_started:false});
  write('provenance-validation.json',{decision:'PASS',at:new Date().toISOString(),source_fingerprint:source.fingerprint,source_files:source.files.length,delta,protected_unchanged:true,historical_pins:baseline.historical_publication.length,snapshots:baseline.snapshots.length});
  write('cleanup-validation.json',{decision:'PASS',at:new Date().toISOString(),observation:ref(`${OUT}/cleanup-observation.json`)});
  console.log(JSON.stringify({decision:'PASS',rows:51,tests:72,full:all.length-1,coverage:100*hit/total,delta:delta.length}));
}
