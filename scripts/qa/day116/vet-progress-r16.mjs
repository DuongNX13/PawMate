import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r16';
export const PROD='mobile/lib/features/vets/presentation/vet_map_screen.dart';
export const TEST='mobile/test/features/day116_vet_owner_recovery_test.dart';
export const SPECS=[['ST-02','P1-08','real retry restores query'],['ST-02','P1-09','real retry restores query'],['ST-06','P1-08','clear filters removes stale actions'],['UX-28','P1-08','clear filters removes stale actions']];
export const names=s=>[1,1.3,2].map(x=>`D116 R16 ${s[0]} ${s[1]} text${x.toFixed(1)} ${s[2]}`);
export function parse(log,exit){
  assert.equal(exit,0);const e=log.split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)]}catch{return[]}});
  const done=e.filter(x=>x.type==='done');assert.equal(done.length,1);assert.equal(done[0].success,true);
  const tests=e.filter(x=>x.type==='testStart'&&!/^(loading |\()/.test(x.test.name)).map(x=>{const end=e.filter(y=>y.type==='testDone'&&y.testID===x.test.id);assert.equal(end.length,1);assert.equal(end[0].result,'success');return{name:x.test.name,skip:end[0].skipped}});
  assert(tests.length);return{passed:tests.filter(x=>!x.skip).map(x=>x.name),skipped:tests.filter(x=>x.skip).map(x=>x.name),skip_reasons:e.filter(x=>x.type==='print'&&x.message.startsWith('Skip: ')).map(x=>x.message.slice(6).trim())};
}
const key=r=>`${r.state_id}/${r.family_id}/${r.phase}`;
export const counts=rows=>({total:rows.length,tested:rows.filter(r=>r.status==='TESTED').length,not_applicable_verified:rows.filter(r=>r.status==='NOT_APPLICABLE_VERIFIED').length,review_required:rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length});
export function validate(d){
  assert.equal(d.day,116);assert.equal(d.decision,'BLOCKED');assert.equal(d.kind,'PROGRESS_NOT_EXIT');assert.equal(d.next_day_started,false);assert.equal(d.native,'NOT_RUN');assert.equal(d.review,'SELF_CHECK');
  assert.match(d.source_fingerprint,/^[a-f0-9]{64}$/);assert.deepEqual(d.delta,[PROD,TEST].sort());assert.deepEqual(d.production_delta,[PROD]);
  assert.equal(d.rows.length,150);assert.equal(new Set(d.rows.map(key)).size,150);assert.deepEqual(d.rows.map(key).sort(),d.original_identity.slice().sort());
  assert.deepEqual(counts(d.rows),{total:150,tested:108,not_applicable_verified:5,review_required:36,reconciliation_required:1});assert.equal(d.open,37);assert.equal(d.new_bindings.length,4);
  for(const s of SPECS){const b=d.new_bindings.find(x=>x.state_id===s[0]&&x.family_id===s[1]);assert(b);assert.equal(b.execution,'PASS');assert.equal(b.basis_verified,true);assert.equal(b.source_fingerprint,d.source_fingerprint);assert.deepEqual(b.test_names,names(s));assert(b.outcome.length>30);assert.equal(b.capture_count,6);const r=d.rows.find(x=>x.state_id===s[0]&&x.family_id===s[1]);assert.equal(r.status,'TESTED');assert.equal(r.proof.source_fingerprint,d.source_fingerprint);}
  assert.equal(d.focused.passed.length,12);assert.equal(new Set(d.focused.passed).size,12);assert.deepEqual(d.focused.skipped,[]);
  for(const n of SPECS.flatMap(names)){assert(d.focused.passed.includes(n));assert(d.affected.passed.includes(n));assert(d.full.passed.includes(n));}
  assert.equal(d.full.passed.length,1183);assert.deepEqual(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);assert.deepEqual(d.full.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);
  assert.equal(d.analyze_exit,0);assert.equal(d.build_exit,0);assert.equal(d.capture_triplets,24);assert.equal(d.red_failed,7);assert.equal(d.counterfactual_failed,7);assert.equal(d.cleanup,'PASS');assert.equal(d.provenance,'PASS');assert.equal(d.historical_receipts_require_final_equivalence,true);
  assert.deepEqual(d.defects,[{id:'D116-P07',status:'CLOSED_WIDGET_SCOPE'},{id:'D116-P08',status:'CLOSED_WIDGET_SCOPE'}]);
  return{decision:'PASS',scope:'R16 local progress consistency only',day_acceptance:'BLOCKED'};
}
const write=(p,d)=>fs.writeFileSync(path.join(ROOT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});
export function publish(checkpoint){
  const baseline=read(`${OUT}/baseline.json`);baseline.protected.filter(x=>x.path!==PROD).forEach(verifyArtifact);
  const files=inventory(),source_fingerprint=fingerprint(files),old=new Map(baseline.files.map(x=>[x.path,x.sha256]));const delta=files.filter(x=>old.get(x.path)!==x.sha256).map(x=>x.path).sort();assert.deepEqual(delta,[PROD,TEST].sort());assert(baseline.files.every(f=>files.some(x=>x.path===f.path)));
  const command=n=>{const r=read(`${OUT}/${n}.result.json`);assert.equal(r.exit_code,0);assert(r.finished_at);return{r,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${n}.${s}`))}};
  const focused=command('vet-scroll-corrected-r16'),affected=command('affected-r16'),full=command('full-r16'),analyze=command('analyze-r16'),build=command('build-r16');command('validator-r16');
  const results=c=>parse(fs.readFileSync(c.r.stdout,'utf8'),c.r.exit_code);
  const captures=fs.readdirSync(path.join(ROOT,OUT,'captures-final')).filter(n=>n.endsWith('.json')).map(n=>{const p=`${OUT}/captures-final/${n}`,j=read(p),stem=p.slice(0,-5);assert.equal(j.width,320);assert.equal(j.height,568);assert.equal(j.capture_strategy,'app-root-overlay-composite');const png=ref(stem+'.png');assert.equal(png.bytes,j.bytes);assert(results(focused).passed.includes(j.test));return{test:j.test,pins:[ref(p),png,ref(stem+'.semantics.txt')]}});
  assert.equal(captures.length,24);
  const matrix=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r15/state-application-matrix.json')),original_identity=matrix.rows.map(key),contract=read('output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/contract.json');
  const new_bindings=SPECS.map(s=>{const r=matrix.rows.find(x=>x.state_id===s[0]&&x.family_id===s[1]);assert.equal(r.status,'REVIEW_REQUIRED');const media=captures.filter(x=>names(s).includes(x.test));const outcome=s[0]==='ST-02'?'Actual API503 -> real Retry -> same query and retained filters -> exact returned vet; no stale actions or unexpected location request.':'Filtered real map request -> no stale selected vet, call/directions or load-more -> actual Clear resets filters atomically -> one same-center query restores exact vet, no extra GPS.';const proof={state_id:s[0],family_id:s[1],execution:'PASS',basis_verified:true,basis:contract.rows.find(x=>x.id===s[0]).basis,source_fingerprint,test_names:names(s),text_scales:[1,1.3,2],capture_count:media.length,outcome,scope:'WIDGET_DECLARED_API_LOCATION_MAP_DOUBLES'};Object.assign(r,{status:'TESTED',reason:outcome,proof,evidence:[...media.flatMap(x=>x.pins),...focused.pins,...full.pins,ref(TEST)]});return proof});
  const failures=n=>{const r=read(`${OUT}/${n}.result.json`);assert.equal(r.exit_code,1);return fs.readFileSync(r.stdout,'utf8').split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)]}catch{return[]}}).filter(e=>e.type==='testDone'&&!e.hidden&&e.result==='error').length};
  const red=read(`${OUT}/red-source.json`);red.snapshots.forEach(verifyArtifact);assert.equal(fs.readFileSync(path.join(ROOT,PROD)).equals(fs.readFileSync(path.join(ROOT,OUT,'vet_map_screen.dart.fixed.txt'))),true);
  const cleanup=read(`${OUT}/cleanup.json`);assert.equal(cleanup.decision,'PASS');assert.deepEqual(cleanup.owned_runtime_processes,[]);assert.equal(cleanup.source_fingerprint,source_fingerprint);
  const d={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta,production_delta:[PROD],rows:matrix.rows,original_identity,new_bindings,open:37,focused:results(focused),affected:results(affected),full:results(full),analyze_exit:0,build_exit:0,capture_triplets:24,red_failed:failures('vet-product-red-r16'),counterfactual_failed:failures('counterfactual-r16'),cleanup:'PASS',provenance:'PASS',historical_receipts_require_final_equivalence:true,defects:[{id:'D116-P07',status:'CLOSED_WIDGET_SCOPE'},{id:'D116-P08',status:'CLOSED_WIDGET_SCOPE'}]};
  const validation=validate(d);matrix.counts=counts(matrix.rows);matrix.current_source_fingerprint=source_fingerprint;matrix.historical_receipts_require_final_equivalence=true;
  fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(ROOT,OUT,'production-debug.apk'),fs.constants.COPYFILE_EXCL);fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,OUT,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const da=fs.readFileSync(path.join(ROOT,OUT,'lcov.info'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('DA:'));const coverage={hit:da.filter(l=>Number(l.split(',')[1])>0).length,total:da.length};coverage.percent=coverage.hit/coverage.total*100;
  write(`${OUT}/source.json`,{files,source_fingerprint,delta});write(`${OUT}/state-application-matrix.json`,matrix);write(`${OUT}/progress.json`,d);write(`${OUT}/progress-validation.json`,validation);write(`${OUT}/coverage.json`,coverage);
  const report='docs/qa/day116/DAY116_CONTINUATION_20261015_R16.md';assert(/^Knowledge log\/knowledge_[0-9_-]+\.md$/.test(checkpoint));for(const p of [report,checkpoint]){const t=fs.readFileSync(path.join(ROOT,p),'utf8');assert(!t.includes('TODO:'));for(const m of t.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));}
  // Never pin the publishing wrapper's open streams. All other command writers
  // are terminal and their result files were checked before publication.
  const artifacts=fs.readdirSync(path.join(ROOT,OUT),{recursive:true}).filter(n=>fs.statSync(path.join(ROOT,OUT,n)).isFile()&&!/^publication[^/\\]*\./.test(n)).map(n=>ref(`${OUT}/${n.replaceAll('\\','/')}`));
  artifacts.push(...[PROD,TEST,report,checkpoint,'scripts/qa/day116/vet-progress-r16.mjs','scripts/qa/day116/vet-progress-r16.test.mjs','scripts/qa/day116/vet-baseline-r16.mjs'].map(ref));artifacts.forEach(verifyArtifact);
  write(`${OUT}/manifest.json`,{source_fingerprint,artifacts});const gate='docs/management/gates/D116-PROGRESS-20261015-R16.json';write(gate,{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',source_fingerprint,counts:counts(matrix.rows),open_binding_count:37,new_tested_bindings:4,defects:d.defects,full:{passed:d.full.passed.length,skipped:d.full.skipped},analyze_exit:0,build_exit:0,coverage,apk:ref(`${OUT}/production-debug.apk`),next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',historical_receipts_require_final_equivalence:true,report:ref(report),checkpoint:ref(checkpoint),manifest:ref(`${OUT}/manifest.json`)});
  const stable=[...artifacts,ref(`${OUT}/manifest.json`),ref(gate),ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md')];stable.forEach(verifyArtifact);assert.equal(fingerprint(inventory()),source_fingerprint);write(`${OUT}/publication-seal.json`,{at:new Date().toISOString(),decision:'PASS',day_acceptance:'BLOCKED',source_fingerprint,stable_files:stable});console.log(JSON.stringify({publication:'PASS',counts:counts(matrix.rows),open:37,source_fingerprint,coverage,apk:ref(`${OUT}/production-debug.apk`)}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)&&process.argv[2]==='publish')publish(process.argv[3]);
