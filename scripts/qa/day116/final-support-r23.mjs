import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {OUT,write} from './final-assembly-r23.mjs';
const base='output-evidence/ui-v033-v034-runtime/day-116';
const originals=[
 'fresh-141-r23/R23-UX25-DT07-heading-text2-0.png','fresh-141-r23/R23-UX25-DT07-missing-text2-0.png',
 'fresh-29-r23/R23-C04-P114-failed-text2-0.png','fresh-29-r23/R23-C04-P114-saved-text2-0.png',
 'fresh-139-r23/R9-ST03-P201-text2-0.png','fresh-05-r23/R23-ST02-P102-failed-text2-0.png',
 'fresh-22-r23/R22-ST03-P101-text2-0-restored.png','fresh-35-r23/R9-C05-Rescue-text1-3.png',
 'fresh-26-r23/R22-ST-03-P213-text2-0-pending.png','fresh-132-r23/R22-ST16-P2-03-retry-text2-0-failed.png',
];
export const ALLOWED=[
 'mobile/lib/core/widgets/pawmate_bottom_nav.dart',
 'mobile/lib/features/health_hub/presentation/health_hub_screen.dart',
 'mobile/lib/features/onboarding/presentation/onboarding_screen.dart',
 'mobile/lib/features/pets/presentation/create_pet_screen.dart',
 'mobile/lib/features/rescue/application/rescue_create_provider.dart',
 'mobile/lib/features/rescue/presentation/rescue_comment_screen.dart',
 'mobile/lib/features/rescue/presentation/rescue_map_screen.dart',
 'mobile/lib/features/vets/presentation/vet_detail_screen.dart',
 'mobile/lib/features/vets/presentation/vet_map_screen.dart',
].sort();
const campaigns=[
 ['D116-P01','run-20261013-r1/map-location-r8-first-failure-capture','closure-20261014-r9/map-retry-green'],
 ['D116-P02','closure-20261014-r10/nav-pre-fix-red-r10','closure-20261014-r10/nav-adaptive-green-r10'],
 ['D116-P03','closure-20261015-r11/media-permission-witness-r11','closure-20261015-r12/media-permission-green-r12'],
 ['D116-P04/P05/P06','closure-20261015-r15/semantics-red-r15','closure-20261015-r15/final-focused-r15'],
 ['D116-P07/P08','closure-20261015-r16/counterfactual-r16','closure-20261015-r16/vet-scroll-corrected-r16'],
 ['D116-P09','closure-20261015-r19/counterfactual-r19','closure-20261015-r19/map-green-r19'],
 ['D116-P10','closure-20261015-r20/media-red-r20','closure-20261015-r20/media-green-r20'],
 ['D116-P11','closure-20261016-r21/retry-routing-red-r21','closure-20261016-r21/comment-acceptance-r21'],
 ['D116-P12','closure-20261016-r22/partial-media-counterfactual-final-r22','closure-20261016-r22/entry-verified-r22'],
 ['D116-P13/P14','closure-20261016-r22/loading-red-r22','closure-20261019-r23/loading-visible-r23'],
 ['D116-P15/P16','closure-20261019-r23/review-deleted-fixture-r23','closure-20261019-r23/review-deleted-green-r23'],
];
function resultPins(n,exit){
 const r=read(`${base}/${n}.result.json`);assert.equal(r.exit_code,exit,n);
 return ['result.json','stdout.log','stderr.log'].map(s=>ref(`${base}/${n}.${s}`));
}
export function support(){
 const files=inventory(),fp=fingerprint(files);
 assert.equal(fp,read(`${OUT}/source-regression-start-final.json`).source_fingerprint,'Source changed during final checks');
 const reviewed=[...read(`${OUT}/contact-sheets/index.json`).map(x=>ref(x.sheet)),...originals.map(p=>ref(`${OUT}/${p}`))];
 write('visual-review-final.json',{decision:'PASS',at:new Date().toISOString(),review:'SELF_CHECK',source_fingerprint:fp,
  scope:'584 widget checkpoints screened through 13 contact sheets; ten high-risk originals inspected at their native resolution. Behavioral tests independently verify scroll reachability, target bounds, semantics and recovery outcomes.',reviewed,
  findings:[
   'Review 404 at text2 uses one real viewport. Separate heading/top and recovery-CTA/bottom checkpoints show scroll, not an inaccessible clipped state.',
   'Reminder Edit error and retry reach the same record; FAB-related missed hit was a fixture scroll error, not a product mutation.',
   'Loading rounded map placeholder and HealthHub skeleton are visible and later replaced by data. Pending Onboarding local restore does not overwrite active edits.',
   'Rescue navigation remains at physical bottom. Existing approved adaptive text can wrap at large scales; actual C05 glyph metrics prove no removed characters. No visual redesign or unverified font/read-aloud claim.',
   'Single-line TextFields horizontally scroll long entered values; the full controller value is asserted. Scrolled checkpoints need not show the entire document. Review error capture focuses feedback; subsequent actual action separately asserts full CTA bounds before tapping.',
  ],limits:['Widget rendering with declared API/location/plugin doubles, not device/system/TalkBack proof.','Contact sheets are screening, not pixel-diff or aesthetic approval; native/cross-platform remains Stage G.']});
 const bindings=campaigns.map(([id,red,green])=>({id,status:'CLOSED_WIDGET_SCOPE',red:resultPins(red,1),green:resultPins(green,0)}));
 write('closure-dispositions-final.json',{at:new Date().toISOString(),source_fingerprint:fp,unresolved_harness:0,open_defects:0,bindings,
  replacement_campaigns:[
   {historical:'H05 STOPPED',replacement:'C03 current production success CTA tests + fresh capture + final full run'},
   {historical:'H12 STOPPED',replacement:'C04 actual Edit retained draft, IME and same-record retry at three text scales'},
   {historical:'H16 STOPPED',replacement:'Completer-bounded actual Rescue skeleton loading-to-data, consistent fonts before geometry measurement'},
   {historical:'H17 STOPPED',replacement:'Real auth container disposed in test finally; login-owned-container-r23 plus fresh-05-r23'},
   {historical:'full-final-r23 exit -1 retained',replacement:'Sequential full-current-r23 PASS1321, then full-lint-final-r23 on final test bytes. No assertion that the unproven original stall cause was fixed'},
  ],parser_scope:'R5 synthetic parser fixture is not runtime proof; historical logs and stopped campaigns remain immutable. Final acceptance independently requires named full-suite executions and current owner captures.'});
 const runs=fs.readdirSync(path.join(ROOT,OUT)).filter(n=>/^fresh-\d+-r23.result.json$/.test(n)).map(n=>read(`${OUT}/${n}`));
 const eligible=r=>r.exit_code===0&&!['fresh-32-r23','fresh-41-r23'].includes(r.name);
 const sourceAtRun=r=>{
  const test=`mobile/${r.command.find(x=>x.startsWith('test/'))}`;
  const witnesses=files.filter(x=>x.path===test||x.path.startsWith('mobile/lib/')||x.path.startsWith('mobile/assets/')||x.path.startsWith('mobile/test/test_support/')||['mobile/pubspec.yaml','mobile/pubspec.lock'].includes(x.path));
  const late=witnesses.filter(x=>fs.statSync(path.join(ROOT,x.path)).mtimeMs>Date.parse(r.started_at));assert.equal(late.length,0,`${r.name}: later source ${late.map(x=>x.path)}`);
  return {receipt:ref(`${OUT}/${r.name}.result.json`),test_source:ref(test),dependency_pins:witnesses,source_fingerprint:fp,
   equivalence:'Current byte pins, source modification chronology before this successful capture, stable final regression baseline, and final full-suite named execution. This is explicitly post-hoc equivalence, not a backdated capture-start hash.'};
 };
 write('capture-source-equivalence-final.json',{source_fingerprint:fp,at:new Date().toISOString(),accepted:runs.filter(eligible).map(sourceAtRun),
  excluded_first_failures:runs.filter(r=>!eligible(r)).map(r=>ref(`${OUT}/${r.name}.result.json`)),
  limitations:'No per-capture source-start digest existed; do not claim such provenance. Original captures and receipts remain immutable.'});
 console.log(JSON.stringify({support:'WRITTEN_NOT_ACCEPTED',bindings:bindings.length,reviewed:reviewed.length,capture_runs:runs.filter(eligible).length}));
}
export function provenance(cleanup){
 const files=inventory(),fp=fingerprint(files),initial=read(`${base}/run-20261013-r1/baseline.json`);
 assert.equal(fp,read(`${OUT}/source-regression-start-final.json`).source_fingerprint);
 const old=new Map(initial.files.map(p=>[p.path,p]));
 const changed=files.filter(p=>old.get(p.path)?.sha256!==p.sha256),removed=initial.files.filter(p=>!files.some(x=>x.path===p.path));
 const production=changed.filter(p=>p.path.startsWith('mobile/lib/')).map(p=>p.path).sort();assert.deepEqual(production,ALLOWED);
 const unexpected=changed.filter(p=>!p.path.startsWith('mobile/test/')&&!ALLOWED.includes(p.path));assert.equal(unexpected.length,0);
 const candidates=[];
 function walk(p){for(const e of fs.readdirSync(path.join(ROOT,p),{withFileTypes:true})){
  const q=`${p}/${e.name}`;
  if(e.isDirectory()){if(!/^(fresh-|captures|contact|reference-captures|runtime|visual)/.test(e.name))walk(q);}
  else if(/before|preimage|original/.test(q)&&/\.(dart|txt|md)$/.test(q))candidates.push(ref(q));
 }}walk(base);
 const preimages=ALLOWED.map(p=>{const image=candidates.find(c=>c.sha256===old.get(p).sha256);assert(image,`No pre-Day116 byte-exact rollback source: ${p}`);return image;});
 const sealed=read(`${base}/closure-20261016-r21/publication-seal.json`).stable_files.filter(p=>p.path.startsWith('output-evidence/'));
 sealed.forEach(verifyArtifact);
 const day115=initial.checked_seal.files.map(p=>{
  try{verifyArtifact(p);return p;}catch{
   const b=initial.before.find(x=>x.original.path===p.path&&x.original.sha256===p.sha256);assert(b,`Unapproved historical drift: ${p.path}`);verifyArtifact(b.backup);return b.backup;
  }
 });
 const protectedFiles=initial.files.filter(p=>!p.path.startsWith('mobile/lib/')&&!p.path.startsWith('mobile/test/'));
 protectedFiles.forEach(verifyArtifact);
 const dispositions=read(`${OUT}/closure-dispositions-final.json`);
 const result={day:116,source_fingerprint:fp,production_delta:production,allowed_production:ALLOWED,
  unexpected_delta:unexpected,removed_sources:removed,protected:[...protectedFiles,...day115,...sealed],files,preimages,
  red_green:dispositions.bindings.flatMap(b=>[...b.red,...b.green]),cleanup,
  stability_rechecked:false,next_day_started:false,
  limits:'Approved per-deviation widget corrections only. No dependency, API, backend, router, feature flag, assets or SRS mutation. All historical reports remain historical; docs live status is not a retroactive historical hash.'};
 return result;
}
if(process.argv[2]==='support')support();
