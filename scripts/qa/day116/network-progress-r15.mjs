import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
// Keep publication entrypoints out of the import graph. Historical publishers
// execute their CLI under argv=publish, so even a parser import can write history.
function parseTests(log,exit) {
  assert.equal(exit,0);
  const events=log.split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)];}catch{return[];}});
  const done=events.filter(e=>e.type==='done');assert.equal(done.length,1);assert.equal(done[0].success,true);
  const tests=events.filter(e=>e.type==='testStart'&&!/^(loading |\()/.test(e.test.name)).map(e=>{
    const ends=events.filter(d=>d.type==='testDone'&&d.testID===e.test.id);assert.equal(ends.length,1);
    return{name:e.test.name,...ends[0]};
  });
  assert(tests.length);assert(tests.every(t=>t.result==='success'));
  return{passed:tests.filter(t=>!t.skipped).map(t=>t.name),skipped:tests.filter(t=>t.skipped).map(t=>t.name),skip_reasons:events.filter(e=>e.type==='print'&&e.message.startsWith('Skip: ')).map(e=>e.message.slice(6).trim())};
}
export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r15';
export const TEST='mobile/test/features/day116_network_owner_recovery_test.dart';
export const PROD='mobile/lib/features/rescue/presentation/rescue_comment_screen.dart';
export const SPECS=[
  {state:'ST-02',family:'P2-06',title:'real request retry preserves draft',outcome:'Actual comment API503 -> Retry lists same case twice, restores real comment and preserves unsent draft, with no send/upload.'},
  {state:'ST-02',family:'P2-08',title:'real request retry preserves draft',outcome:'Actual discussion-mode API503 -> Retry lists same case twice, restores real discussion comment and preserves unsent draft, with no send/upload.'},
  {state:'ST-02',family:'P2-04',title:'real detail retry restores same case',outcome:'Production detail provider reaches terminal error after ten bounded automatic retries; actual manual Retry requests same case once more and restores content/share/comment CTA.'},
  {state:'ST-01',family:'P2-11',title:'offline retry restores saved request draft',outcome:'Actual offline request form hides Submit until Retry reloads exact listing and saved care draft; no request/chat/decision mutation.'},
  {state:'ST-18',family:'P2-08',title:'real send retry preserves payload key',outcome:'Actual discussion semantic Send with IME -> failure preserves body/key -> actual Retry reuses identical body/media/reply/key, stores one comment and clears draft.'},
];
export const names=s=>[1,1.3,2].map(x=>`D116 R15 ${s.state} ${s.family} text${x.toFixed(1)} ${s.title}`);
export const actionNames=['P2-06','P2-08'].flatMap(f=>[1,1.3,2].map(x=>`D116 R15 D116-P04 ${f} text${x.toFixed(1)} semantics media actions and closed state`));
const key=r=>`${r.state_id}/${r.family_id}/${r.phase}`;
const counts=rows=>({total:rows.length,tested:rows.filter(r=>r.status==='TESTED').length,not_applicable_verified:rows.filter(r=>r.status==='NOT_APPLICABLE_VERIFIED').length,review_required:rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length});
export function validate(d){
  assert.equal(d.day,116);assert.equal(d.kind,'PROGRESS_NOT_EXIT');assert.equal(d.decision,'BLOCKED');
  assert.equal(d.next_day_started,false);assert.equal(d.native,'NOT_RUN');assert.equal(d.review,'SELF_CHECK');
  assert.match(d.source_fingerprint,/^[a-f0-9]{64}$/);assert.deepEqual(d.production_delta,[PROD]);assert.deepEqual(d.source_delta,[PROD,TEST].sort());
  assert.equal(d.rows.length,150);assert.equal(new Set(d.rows.map(key)).size,150);assert.deepEqual(d.rows.map(key).sort(),d.original_identity.slice().sort());
  assert.deepEqual(d.counts,counts(d.rows));assert.deepEqual(d.counts,{total:150,tested:104,not_applicable_verified:5,review_required:40,reconciliation_required:1});
  assert.equal(d.open_binding_count,41);assert.equal(d.new_bindings.length,5);
  for(const s of SPECS){const b=d.new_bindings.find(x=>x.state_id===s.state&&x.family_id===s.family);assert(b);assert.equal(b.execution,'PASS');assert.equal(b.basis_verified,true);assert.equal(b.source_fingerprint,d.source_fingerprint);assert.deepEqual(b.test_names,names(s));assert.equal(b.outcome,s.outcome);assert(b.media_count>=6);assert.deepEqual(b.text_scales,[1,1.3,2]);const r=d.rows.find(x=>x.state_id===s.state&&x.family_id===s.family);assert.equal(r.status,'TESTED');assert.equal(r.proof.source_fingerprint,d.source_fingerprint);}
  const required=[...SPECS.flatMap(names),...actionNames];assert.equal(new Set(d.focused.passed).size,21);assert.equal(d.focused.passed.length,21);assert.deepEqual(d.focused.skipped,[]);
  for(const n of required){assert(d.focused.passed.includes(n));assert(d.affected.passed.includes(n));assert(d.full.passed.includes(n));}
  assert.equal(d.full.passed.length,1171);assert.deepEqual(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);assert.deepEqual(d.full.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);assert.deepEqual(d.affected.skipped,[]);
  assert.equal(d.analyze_exit,0);assert.equal(d.build_exit,0);assert.equal(d.capture_triplets,39);assert.equal(d.cleanup,'PASS');assert.equal(d.provenance,'PASS');assert.equal(d.st16_closed,false);assert.equal(d.historical_receipts_require_final_equivalence,true);
  assert.deepEqual(d.defects.map(x=>[x.id,x.status]),['D116-P04','D116-P05','D116-P06'].map(x=>[x,'CLOSED_WIDGET_SCOPE']));
  assert.equal(d.red_evidence.p04_failed,9);assert.equal(d.red_evidence.p05_layout_failed,1);assert.equal(d.red_evidence.p06_sheet_failed,1);
  return {decision:'PASS',scope:'R15 progress consistency and closed widget defects, not whole-Day acceptance',day_acceptance:'BLOCKED'};
}
const write=(p,d)=>fs.writeFileSync(path.join(ROOT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});
const command=n=>{const c=read(`${OUT}/${n}.result.json`);assert.equal(c.exit_code,0);assert(c.finished_at);return{result:c,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${n}.${s}`))};};
export function publish(checkpoint){
  const baseline=read(`${OUT}/baseline.json`);baseline.protected.filter(f=>f.path!==PROD).forEach(verifyArtifact);
  const files=inventory(),source_fingerprint=fingerprint(files),before=new Map(baseline.files.map(f=>[f.path,f]));const delta=files.filter(f=>before.get(f.path)?.sha256!==f.sha256).map(f=>f.path).sort();assert.deepEqual(delta,[PROD,TEST].sort());assert(baseline.files.every(f=>files.some(n=>n.path===f.path)));
  const focused=command('focused-current-r15'),affected=command('affected-r15'),full=command('full-r15'),analyze=command('analyze-final-r15'),build=command('build-r15');
  const results=c=>parseTests(fs.readFileSync(c.result.stdout,'utf8'),c.result.exit_code);
  const caps=fs.readdirSync(path.join(ROOT,OUT,'captures-current')).sort();assert.equal(caps.length,117);const focusedResults=results(focused);
  const captures=caps.filter(f=>f.endsWith('.json')).map(f=>{const p=`${OUT}/captures-current/${f}`,c=read(p),stem=p.slice(0,-5);assert.equal(c.width,320);assert.equal(c.height,568);assert.equal(c.capture_strategy,'app-root-overlay-composite');assert(focusedResults.passed.includes(c.test));const png=ref(stem+'.png');assert.equal(png.bytes,c.bytes);return{test:c.test,pins:[ref(p),png,ref(stem+'.semantics.txt')]};});
  const matrix=structuredClone(read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r14/state-application-matrix.json')),original_identity=matrix.rows.map(key),contract=read('output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/contract.json');
  const new_bindings=SPECS.map(s=>{const row=matrix.rows.find(r=>r.state_id===s.state&&r.family_id===s.family);assert.equal(row.status,'REVIEW_REQUIRED');const test_names=names(s),media=captures.filter(c=>test_names.includes(c.test)).flatMap(c=>c.pins);const proof={state_id:s.state,family_id:s.family,execution:'PASS',scope:'WIDGET_WITH_DECLARED_API_PLUGIN_DOUBLES',source_fingerprint,test_names,text_scales:[1,1.3,2],outcome:s.outcome,basis_verified:true,basis:contract.rows.find(r=>r.id===s.state).basis,media_count:media.filter(x=>x.path.endsWith('.png')).length};Object.assign(row,{status:'TESTED',reason:s.outcome,proof,evidence:[...media,...focused.pins,...full.pins,ref(TEST)]});return proof;});
  matrix.counts=counts(matrix.rows);matrix.current_source_fingerprint=source_fingerprint;matrix.historical_receipts_require_final_equivalence=true;
  const red=read(`${OUT}/red-source.json`);assert.equal(red.red.filter(x=>x.result==='error').length,9);red.snapshots.forEach(verifyArtifact);
  for(const n of ['semantics-red-r15','semantics-green-r15','sheet-diagnostic-r15'])assert.equal(read(`${OUT}/${n}.result.json`).exit_code,1);
  const defects=['D116-P04','D116-P05','D116-P06'].map(id=>({id,status:'CLOSED_WIDGET_SCOPE',production_file:PROD,regression:actionNames,scope:'No native TalkBack claim; no navigation, backend, API or feature-flag change.'}));
  fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(ROOT,OUT,'production-debug.apk'),fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,OUT,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const lines=fs.readFileSync(path.join(ROOT,OUT,'lcov.info'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('DA:')).map(l=>Number(l.split(',')[1]));const coverage={hit:lines.filter(Boolean).length,total:lines.length,percent:lines.filter(Boolean).length/lines.length*100};
  const cleanup=read(`${OUT}/cleanup.json`);assert.equal(cleanup.decision,'PASS');assert.deepEqual(cleanup.owned_runtime_processes,[]);
  const d={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,source_delta:delta,production_delta:[PROD],rows:matrix.rows,original_identity,new_bindings,counts:matrix.counts,open_binding_count:41,focused:focusedResults,affected:results(affected),full:results(full),analyze_exit:0,build_exit:0,capture_triplets:39,cleanup:'PASS',provenance:'PASS',st16_closed:false,historical_receipts_require_final_equivalence:true,defects,red_evidence:{p04_failed:9,p05_layout_failed:1,p06_sheet_failed:1},apk:ref(`${OUT}/production-debug.apk`),coverage};
  const validation=validate(d);write(`${OUT}/source.json`,{at:new Date().toISOString(),files,source_fingerprint,delta});write(`${OUT}/state-application-matrix.json`,matrix);write(`${OUT}/progress.json`,d);write(`${OUT}/progress-validation.json`,validation);write(`${OUT}/coverage.json`,coverage);
  const report='docs/qa/day116/DAY116_CONTINUATION_20261015_R15.md';assert(/^Knowledge log\/knowledge_[0-9_-]+\.md$/.test(checkpoint));
  for(const f of [report,checkpoint]){const text=fs.readFileSync(path.join(ROOT,f),'utf8');assert(!text.includes('TODO:'));for(const m of text.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));}
  const all=fs.readdirSync(path.join(ROOT,OUT),{recursive:true}).filter(f=>fs.statSync(path.join(ROOT,OUT,f)).isFile()&&!/publication-r15\./.test(f)).map(f=>ref(`${OUT}/${f.replaceAll('\\','/')}`));
  const artifacts=[...all,ref(TEST),ref(PROD),ref(report),ref(checkpoint),ref('scripts/qa/day116/network-progress-r15.mjs'),ref('scripts/qa/day116/network-progress-r15.test.mjs'),ref('scripts/qa/day116/network-baseline-r15.mjs'),ref('scripts/qa/day116/network-cleanup-r15.mjs')];artifacts.forEach(verifyArtifact);assert.equal(read(`${OUT}/validator-final-r15.result.json`).exit_code,0);
  write(`${OUT}/manifest.json`,{at:new Date().toISOString(),source_fingerprint,artifacts});
  const gate='docs/management/gates/D116-PROGRESS-20261015-R15.json';write(gate,{day:116,decision:'BLOCKED',kind:'PROGRESS_NOT_EXIT',source_fingerprint,counts:d.counts,open_binding_count:41,new_tested_bindings:5,defects,full:{passed:d.full.passed.length,skipped:d.full.skipped},analyze_exit:0,build_exit:0,coverage,apk:d.apk,next_day_started:false,historical_receipts_require_final_equivalence:true,native:'NOT_RUN',review:'SELF_CHECK',report:ref(report),checkpoint:ref(checkpoint),manifest:ref(`${OUT}/manifest.json`)});
  const stable=[...artifacts,ref(`${OUT}/manifest.json`),ref(gate),ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md')];stable.forEach(verifyArtifact);assert.equal(fingerprint(inventory()),source_fingerprint);write(`${OUT}/publication-seal.json`,{at:new Date().toISOString(),decision:'PASS',day_acceptance:'BLOCKED',source_fingerprint,stable_files:stable});
  console.log(JSON.stringify({publication:'PASS',day116:'BLOCKED',counts:d.counts,open:41,new_bindings:5,full:d.full.passed.length,coverage,apk:d.apk,source_fingerprint}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)&&process.argv[2]==='publish')publish(process.argv[3]);
