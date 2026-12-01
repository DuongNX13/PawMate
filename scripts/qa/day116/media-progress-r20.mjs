import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
import {parse,counts} from './vet-progress-r16.mjs';
export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r20';
const PREV='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r19';
export const PROD='mobile/lib/features/pets/presentation/create_pet_screen.dart';
export const TEST='mobile/test/features/pets/day116_pet_upload_recovery_test.dart';
export const names=['retry','remove'].flatMap(a=>[1,1.3,2].map(s=>`D116 R20 ST-16 P1-06 ${a} text${s.toFixed(1)}`));
const key=r=>`${r.state_id}/${r.family_id}/${r.phase}`;
const write=(p,d)=>fs.writeFileSync(path.join(ROOT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});
export function validate(d){
  assert.equal(d.day,116);assert.equal(d.kind,'PROGRESS_NOT_EXIT');assert.equal(d.decision,'BLOCKED');assert.equal(d.next_day_started,false);assert.equal(d.native,'NOT_RUN');assert.equal(d.review,'SELF_CHECK');
  assert.match(d.source_fingerprint,/^[a-f0-9]{64}$/);assert.deepEqual(d.delta,[PROD,TEST].sort());assert.deepEqual(d.production_delta,[PROD]);
  assert.equal(d.rows.length,150);assert.equal(new Set(d.rows.map(key)).size,150);assert.deepEqual(d.rows.map(key).sort(),d.original_identity.slice().sort());
  assert.deepEqual(counts(d.rows),{total:150,tested:123,not_applicable_verified:5,review_required:21,reconciliation_required:1});assert.equal(d.open,22);
  const b=d.binding;assert.equal(b.state_id,'ST-16');assert.equal(b.family_id,'P1-06');assert.equal(b.execution,'PASS');assert.equal(b.basis_verified,true);assert.equal(b.source_fingerprint,d.source_fingerprint);assert.deepEqual(b.test_names,names);assert.equal(b.capture_count,15);
  const row=d.rows.find(x=>x.state_id==='ST-16'&&x.family_id==='P1-06');assert.equal(row.status,'TESTED');assert.equal(row.proof.source_fingerprint,d.source_fingerprint);
  for(const name of names)for(const suite of [d.focused,d.affected,d.full])assert(suite.passed.includes(name));
  assert.equal(d.focused.passed.length,9);assert.equal(new Set(d.focused.passed).size,9);assert.deepEqual(d.focused.skipped,[]);
  assert.equal(d.full.passed.length,1231);assert.equal(new Set(d.full.passed).size,1231);
  assert.deepEqual(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);assert.deepEqual(d.full.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);
  for(const k of ['full_exit','analyze_exit','build_exit','validator_exit'])assert.equal(d[k],0);
  assert.equal(d.build_reuse,false);assert.equal(d.red_failed,6);assert.equal(d.red_passed,3);assert.equal(d.capture_triplets,24);
  assert.deepEqual(d.defects,[{id:'D116-P10',status:'CLOSED_WIDGET_SCOPE'}]);assert.equal(d.cleanup,'PASS');assert.equal(d.provenance,'PASS');assert.equal(d.historical_receipts_require_final_equivalence,true);assert.equal(d.final_visual_equivalence,'PENDING');
  return{decision:'PASS',scope:'R20 ST16/P106 widget upload-recovery progress only',day_acceptance:'BLOCKED'};
}
export function publish(checkpoint){
  const baseline=read(`${OUT}/baseline.json`);baseline.protected.filter(x=>x.path!==PROD).forEach(verifyArtifact);verifyArtifact(baseline.predecessor);
  const ledger='docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',seal=read(baseline.predecessor.path);seal.stable_files.filter(x=>![ledger,TEST,PROD].includes(x.path)).forEach(verifyArtifact);
  assert.equal(ref(`${OUT}/before/${ledger}`).sha256,seal.stable_files.find(x=>x.path===ledger).sha256);
  const files=inventory(),source_fingerprint=fingerprint(files),old=new Map(baseline.files.map(x=>[x.path,x.sha256]));const delta=files.filter(x=>old.get(x.path)!==x.sha256).map(x=>x.path).sort();assert.deepEqual(delta,[PROD,TEST].sort());assert.equal(files.length,709);assert(baseline.files.every(f=>files.some(x=>x.path===f.path)));
  for(const p of [PROD,TEST])assert.equal(ref(`${OUT}/before/${p}`).sha256,old.get(p));assert.equal(ref(`${OUT}/red-test.txt`).sha256,ref(TEST).sha256);
  const command=n=>{const r=read(`${OUT}/${n}.result.json`);assert.equal(r.exit_code,0);assert(r.finished_at);return{r,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${n}.${s}`))}};
  const focused=command('media-green-r20'),affected=command('affected-r20'),full=command('full-r20');command('analyze-r20');command('build-r20');command('validator-r20');
  const parsed=c=>parse(fs.readFileSync(c.r.stdout,'utf8'),c.r.exit_code);
  const red=read(`${OUT}/media-red-r20.result.json`);assert.equal(red.exit_code,1);const events=fs.readFileSync(red.stdout,'utf8').split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)]}catch{return[]}});const red_failed=events.filter(x=>x.type==='testDone'&&!x.hidden&&x.result==='error').length,red_passed=events.filter(x=>x.type==='testDone'&&!x.hidden&&x.result==='success'&&!x.skipped).length;
  const captures=fs.readdirSync(path.join(ROOT,OUT,'captures-green')).filter(n=>n.endsWith('.json')).map(n=>{const p=`${OUT}/captures-green/${n}`,c=read(p),stem=p.slice(0,-5),png=ref(stem+'.png');assert.equal(c.width,320);assert.equal(c.height,568);assert.equal(c.capture_strategy,'app-root-overlay-composite');assert.equal(c.bytes,png.bytes);assert(parsed(focused).passed.includes(c.test));return{test:c.test,pins:[ref(p),png,ref(stem+'.semantics.txt')]}});
  const matrix=structuredClone(read(`${PREV}/state-application-matrix.json`)),original_identity=matrix.rows.map(key),contract=read('output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/contract.json'),row=matrix.rows.find(x=>x.state_id==='ST-16'&&x.family_id==='P1-06');assert.equal(row.status,'REVIEW_REQUIRED');
  const media=captures.filter(x=>names.includes(x.test));const binding={state_id:'ST-16',family_id:'P1-06',execution:'PASS',basis_verified:true,basis:contract.rows.find(x=>x.id==='ST-16').basis,owner_basis:'06_Pet_Form!R92',source_fingerprint,test_names:names,capture_count:media.length,outcome:'Actual upload failure after one stored partial pet -> actual Retry same bytes/file/type/ID succeeds without duplicate create; actual Remove drops pending photo only and preserves other draft fields, then Save updates same pet without reupload.',scope:'WIDGET_PRODUCTION_FORM_LIST_SCOPED_ROUTER_DECLARED_API_AND_FILE_READER_DOUBLES'};
  Object.assign(row,{status:'TESTED',reason:binding.outcome,proof:binding,evidence:[...media.flatMap(x=>x.pins),...focused.pins,...full.pins,ref(TEST)]});
  const raw=execFileSync('powershell',['-NoProfile','-Command',"@(Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'flutter_tester.exe') -or ($_.Name -eq 'dart.exe' -and $_.CommandLine -match 'PawMate') } | Select-Object ProcessId,Name,CreationDate) | ConvertTo-Json -Compress"],{encoding:'utf8'});const processes=raw.trim()?JSON.parse(raw):[];assert.deepEqual(Array.isArray(processes)?processes:[processes],[]);
  write(`${OUT}/cleanup.json`,{at:new Date().toISOString(),decision:'PASS',source_fingerprint,owned_runtime_processes:[],scope:'Local tests/analyze/build only; no external fixtures/emulator/services/aliases/settings created.'});
  const d={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta,production_delta:[PROD],rows:matrix.rows,original_identity,binding,open:22,focused:parsed(focused),affected:parsed(affected),full:parsed(full),full_exit:0,analyze_exit:0,build_exit:0,validator_exit:0,build_reuse:false,capture_triplets:captures.length,red_failed,red_passed,defects:[{id:'D116-P10',status:'CLOSED_WIDGET_SCOPE'}],cleanup:'PASS',provenance:'PASS',historical_receipts_require_final_equivalence:true,final_visual_equivalence:'PENDING'};
  const validation=validate(d);matrix.counts=counts(matrix.rows);matrix.current_source_fingerprint=source_fingerprint;matrix.historical_receipts_require_final_equivalence=true;
  fs.copyFileSync(path.join(ROOT,'mobile/build/app/outputs/flutter-apk/app-debug.apk'),path.join(ROOT,OUT,'production-debug.apk'),fs.constants.COPYFILE_EXCL);fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,OUT,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const da=fs.readFileSync(path.join(ROOT,OUT,'lcov.info'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('DA:')),coverage={hit:da.filter(l=>Number(l.split(',')[1])>0).length,total:da.length};coverage.percent=coverage.hit/coverage.total*100;
  write(`${OUT}/source.json`,{files,source_fingerprint,delta});write(`${OUT}/state-application-matrix.json`,matrix);write(`${OUT}/progress.json`,d);write(`${OUT}/progress-validation.json`,validation);write(`${OUT}/coverage.json`,coverage);
  const report='docs/qa/day116/DAY116_CONTINUATION_20261015_R20.md';assert(/^Knowledge log\/knowledge_[0-9_-]+\.md$/.test(checkpoint));for(const p of [report,checkpoint]){const t=fs.readFileSync(path.join(ROOT,p),'utf8');assert(!t.includes('TODO:'));for(const m of t.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));}
  const artifacts=fs.readdirSync(path.join(ROOT,OUT),{recursive:true}).filter(n=>fs.statSync(path.join(ROOT,OUT,n)).isFile()&&!/^publication[^/\\]*\./.test(n)).map(n=>ref(`${OUT}/${n.replaceAll('\\','/')}`));artifacts.push(...[PROD,TEST,report,checkpoint,'scripts/qa/day116/media-progress-r20.mjs','scripts/qa/day116/media-progress-r20.test.mjs','scripts/qa/day116/media-baseline-r20.mjs'].map(ref));artifacts.forEach(verifyArtifact);
  write(`${OUT}/manifest.json`,{source_fingerprint,accepted_capture_folders:['captures-green'],artifacts});const gate='docs/management/gates/D116-PROGRESS-20261015-R20.json';write(gate,{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',source_fingerprint,counts:counts(matrix.rows),open_binding_count:22,new_tested_bindings:1,defects:d.defects,full:{passed:d.full.passed.length,skipped:d.full.skipped},analyze_exit:0,build_exit:0,build_reuse:false,apk:ref(`${OUT}/production-debug.apk`),coverage,next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',final_visual_equivalence:'PENDING',report:ref(report),checkpoint:ref(checkpoint),manifest:ref(`${OUT}/manifest.json`)});
  const stable=[...artifacts,ref(`${OUT}/manifest.json`),ref(gate),ref(ledger)];stable.forEach(verifyArtifact);assert.equal(fingerprint(inventory()),source_fingerprint);write(`${OUT}/publication-seal.json`,{at:new Date().toISOString(),decision:'PASS',day_acceptance:'BLOCKED',source_fingerprint,stable_files:stable});console.log(JSON.stringify({publication:'PASS',counts:counts(matrix.rows),open:22,focused:d.focused.passed.length,affected:d.affected.passed.length,full:d.full.passed.length,source_fingerprint,coverage,pins:stable.length}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)&&process.argv[2]==='publish')publish(process.argv[3]);
