import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
import {parse,counts} from './vet-progress-r16.mjs';

export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r19';
const PREV='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r18';
export const PROD='mobile/lib/features/rescue/presentation/rescue_map_screen.dart';
export const TEST='mobile/test/features/rescue/day116_map_state_recovery_test.dart';
export const SPECS=[
  ['ST-02',6,'Actual Retry after API503 repeats the serialized query, keeps the same location and returns three public cases.'],
  ['ST-05',6,'Unfiltered empty map offers actual Báo mất -> real Rescue Create; no default-filter no-op. Filtered-empty regression clears the query and restores cases.'],
  ['ST-23',9,'Declared platform canvas failure retains selection and list; actual Reload rebuilds the canvas without extra GPS/API; actual case card opens the real detail.'],
];
export const names=s=>[1,1.3,2].map(x=>`D116 R19 ${s[0]} P2-05 recovery text${x.toFixed(1)}`);
const key=r=>`${r.state_id}/${r.family_id}/${r.phase}`;
const write=(p,d)=>fs.writeFileSync(path.join(ROOT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});

export function validate(d){
  assert.equal(d.day,116);assert.equal(d.kind,'PROGRESS_NOT_EXIT');assert.equal(d.decision,'BLOCKED');
  assert.equal(d.next_day_started,false);assert.equal(d.native,'NOT_RUN');assert.equal(d.review,'SELF_CHECK');
  assert.match(d.source_fingerprint,/^[a-f0-9]{64}$/);assert.deepEqual(d.delta,[PROD,TEST].sort());assert.deepEqual(d.production_delta,[PROD]);
  assert.equal(d.rows.length,150);assert.equal(new Set(d.rows.map(key)).size,150);assert.deepEqual(d.rows.map(key).sort(),d.original_identity.slice().sort());
  assert.deepEqual(counts(d.rows),{total:150,tested:122,not_applicable_verified:5,review_required:22,reconciliation_required:1});
  assert.equal(d.open,23);assert.equal(d.new_bindings.length,3);
  for(const s of SPECS){
    const b=d.new_bindings.find(x=>x.state_id===s[0]&&x.family_id==='P2-05');assert(b);
    assert.equal(b.execution,'PASS');assert.equal(b.basis_verified,true);assert.equal(b.source_fingerprint,d.source_fingerprint);
    assert.deepEqual(b.test_names,names(s));assert.equal(b.outcome,s[2]);assert.equal(b.capture_count,s[1]);
    const row=d.rows.find(x=>x.state_id===s[0]&&x.family_id==='P2-05');assert.equal(row.status,'TESTED');assert.equal(row.proof.source_fingerprint,d.source_fingerprint);
    for(const n of names(s))for(const suite of [d.focused,d.affected,d.full])assert(suite.passed.includes(n));
  }
  assert.equal(d.focused.passed.length,12);assert.equal(new Set(d.focused.passed).size,12);assert.deepEqual(d.focused.skipped,[]);
  for(const x of [1,1.3,2])for(const suite of [d.focused,d.affected,d.full])assert(suite.passed.includes(`D116 R19 filtered-empty P2-05 recovery text${x.toFixed(1)}`));
  assert.equal(d.full.passed.length,1225);assert.equal(new Set(d.full.passed).size,1225);
  assert.deepEqual(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);
  assert.deepEqual(d.full.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);
  for(const k of ['full_exit','analyze_exit','build_exit','validator_exit'])assert.equal(d[k],0);
  assert.equal(d.build_reuse,false);assert.equal(d.capture_triplets,27);assert.equal(d.red_failed,3);assert.equal(d.counterfactual_failed,3);
  assert.deepEqual(d.defects,[{id:'D116-P09',status:'CLOSED_WIDGET_SCOPE'}]);assert.equal(d.cleanup,'PASS');assert.equal(d.provenance,'PASS');
  assert.equal(d.historical_receipts_require_final_equivalence,true);assert.equal(d.final_visual_equivalence,'PENDING');
  return{decision:'PASS',scope:'R19 three Rescue Map widget bindings only',day_acceptance:'BLOCKED'};
}

export function publish(checkpoint){
  const baseline=read(`${OUT}/baseline.json`);baseline.protected.filter(x=>x.path!==PROD).forEach(verifyArtifact);verifyArtifact(baseline.predecessor);
  const seal=read(baseline.predecessor.path),ledger='docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md';
  seal.stable_files.filter(x=>x.path!==ledger).forEach(verifyArtifact);
  const oldLedger=seal.stable_files.find(x=>x.path===ledger);assert.equal(ref(`${OUT}/ledger-before-r19.md`).sha256,oldLedger.sha256);
  const files=inventory(),source_fingerprint=fingerprint(files),old=new Map(baseline.files.map(x=>[x.path,x.sha256]));
  const delta=files.filter(x=>old.get(x.path)!==x.sha256).map(x=>x.path).sort();assert.deepEqual(delta,[PROD,TEST].sort());assert.equal(files.length,709);
  assert(baseline.files.every(f=>files.some(x=>x.path===f.path)));
  assert.equal(ref(`${OUT}/p09-red-source/${PROD}`).sha256,old.get(PROD));
  assert.equal(ref(`${OUT}/rescue_map_screen.fixed.txt`).sha256,ref(PROD).sha256);
  assert.equal(ref(`${OUT}/day116_map_state_recovery_test.final.txt`).sha256,ref(TEST).sha256);
  const command=n=>{const r=read(`${OUT}/${n}.result.json`);assert.equal(r.exit_code,0);assert(r.finished_at);return{r,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${n}.${s}`))}};
  const focused=command('map-final-proof-r19'),affected=command('affected-final-r19'),full=command('full-r19');
  command('analyze-r19');command('build-r19');command('validator-r19');
  const parsed=c=>parse(fs.readFileSync(c.r.stdout,'utf8'),c.r.exit_code);
  const failures=n=>{const r=read(`${OUT}/${n}.result.json`);assert.equal(r.exit_code,1);return fs.readFileSync(r.stdout,'utf8').split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)]}catch{return[]}}).filter(x=>x.type==='testDone'&&!x.hidden&&x.result==='error').length};
  const captures=fs.readdirSync(path.join(ROOT,OUT,'captures-final-proof')).filter(n=>n.endsWith('.json')).map(n=>{
    const p=`${OUT}/captures-final-proof/${n}`,c=read(p),stem=p.slice(0,-5),png=ref(stem+'.png');
    assert.equal(c.width,320);assert.equal(c.height,568);assert.equal(c.capture_strategy,'app-root-overlay-composite');assert.equal(c.bytes,png.bytes);assert(parsed(focused).passed.includes(c.test));
    return{test:c.test,pins:[ref(p),png,ref(stem+'.semantics.txt')]};
  });
  const matrix=structuredClone(read(`${PREV}/state-application-matrix.json`)),original_identity=matrix.rows.map(key),contract=read('output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/contract.json');
  const new_bindings=SPECS.map(s=>{
    const row=matrix.rows.find(x=>x.state_id===s[0]&&x.family_id==='P2-05');assert.equal(row.status,'REVIEW_REQUIRED');
    const media=captures.filter(x=>names(s).includes(x.test));
    const proof={state_id:s[0],family_id:'P2-05',execution:'PASS',basis_verified:true,basis:contract.rows.find(x=>x.id===s[0]).basis,source_fingerprint,test_names:names(s),capture_count:media.length,outcome:s[2],scope:'WIDGET_PRODUCTION_SCREENS_SCOPED_ROUTER_DECLARED_API_LOCATION_CANVAS_DOUBLES'};
    Object.assign(row,{status:'TESTED',reason:s[2],proof,evidence:[...media.flatMap(x=>x.pins),...focused.pins,...full.pins,ref(TEST)]});return proof;
  });
  const raw=execFileSync('powershell',['-NoProfile','-Command',"@(Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'flutter_tester.exe') -or ($_.Name -eq 'dart.exe' -and $_.CommandLine -match 'PawMate') } | Select-Object ProcessId,Name,CreationDate) | ConvertTo-Json -Compress"],{encoding:'utf8'});
  const processes=raw.trim()?JSON.parse(raw):[];assert.deepEqual(Array.isArray(processes)?processes:[processes],[]);
  write(`${OUT}/cleanup.json`,{at:new Date().toISOString(),decision:'PASS',source_fingerprint,owned_runtime_processes:[],scope:'Local widget/analyze/Node/build only; no emulator, external services/fixtures, aliases or settings created.'});
  const d={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta,production_delta:[PROD],rows:matrix.rows,original_identity,new_bindings,open:23,focused:parsed(focused),affected:parsed(affected),full:parsed(full),full_exit:0,analyze_exit:0,build_exit:0,validator_exit:0,build_reuse:false,capture_triplets:captures.length,red_failed:failures('map-oracle-red-r19'),counterfactual_failed:failures('counterfactual-r19'),defects:[{id:'D116-P09',status:'CLOSED_WIDGET_SCOPE'}],cleanup:'PASS',provenance:'PASS',historical_receipts_require_final_equivalence:true,final_visual_equivalence:'PENDING'};
  const validation=validate(d);matrix.counts=counts(matrix.rows);matrix.current_source_fingerprint=source_fingerprint;matrix.historical_receipts_require_final_equivalence=true;
  fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(ROOT,OUT,'production-debug.apk'),fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,OUT,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const da=fs.readFileSync(path.join(ROOT,OUT,'lcov.info'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('DA:'));const coverage={hit:da.filter(l=>Number(l.split(',')[1])>0).length,total:da.length};coverage.percent=coverage.hit/coverage.total*100;
  write(`${OUT}/source.json`,{files,source_fingerprint,delta});write(`${OUT}/state-application-matrix.json`,matrix);write(`${OUT}/progress.json`,d);write(`${OUT}/progress-validation.json`,validation);write(`${OUT}/coverage.json`,coverage);
  const report='docs/qa/day116/DAY116_CONTINUATION_20261015_R19.md';assert(/^Knowledge log\/knowledge_[0-9_-]+\.md$/.test(checkpoint));
  for(const p of [report,checkpoint]){const t=fs.readFileSync(path.join(ROOT,p),'utf8');assert(!t.includes('TODO:'));for(const m of t.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));}
  const artifacts=fs.readdirSync(path.join(ROOT,OUT),{recursive:true}).filter(n=>fs.statSync(path.join(ROOT,OUT,n)).isFile()&&!/^publication[^/\\]*\./.test(n)).map(n=>ref(`${OUT}/${n.replaceAll('\\','/')}`));
  artifacts.push(...[PROD,TEST,report,checkpoint,'scripts/qa/day116/map-progress-r19.mjs','scripts/qa/day116/map-progress-r19.test.mjs','scripts/qa/day116/map-baseline-r19.mjs'].map(ref));artifacts.forEach(verifyArtifact);
  write(`${OUT}/manifest.json`,{source_fingerprint,accepted_capture_folders:['captures-final-proof'],artifacts});
  const gate='docs/management/gates/D116-PROGRESS-20261015-R19.json';write(gate,{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',source_fingerprint,counts:counts(matrix.rows),open_binding_count:23,new_tested_bindings:3,defects:d.defects,full:{passed:d.full.passed.length,skipped:d.full.skipped},analyze_exit:0,build_exit:0,build_reuse:false,apk:ref(`${OUT}/production-debug.apk`),coverage,next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',final_visual_equivalence:'PENDING',report:ref(report),checkpoint:ref(checkpoint),manifest:ref(`${OUT}/manifest.json`)});
  const stable=[...artifacts,ref(`${OUT}/manifest.json`),ref(gate),ref(ledger)];stable.forEach(verifyArtifact);assert.equal(fingerprint(inventory()),source_fingerprint);
  write(`${OUT}/publication-seal.json`,{at:new Date().toISOString(),decision:'PASS',day_acceptance:'BLOCKED',source_fingerprint,stable_files:stable});
  console.log(JSON.stringify({publication:'PASS',counts:counts(matrix.rows),open:23,focused:d.focused.passed.length,affected:d.affected.passed.length,full:d.full.passed.length,source_fingerprint,coverage,pins:stable.length}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)&&process.argv[2]==='publish')publish(process.argv[3]);
