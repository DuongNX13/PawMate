import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
import {parse,counts} from './vet-progress-r16.mjs';

export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r18';
const PREV='output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r17';
export const TESTS=['mobile/test/features/day116_notification_owner_entries_test.dart','mobile/test/features/day116_vet_permission_entries_test.dart'];
export const SPECS=[
  ['ST-24','P1-14','actual notification entry empty back and profile',6,'Actual Reminder notification CTA -> empty center with encoded returnTo -> actual Back to Reminder -> reenter -> Profile CTA -> actual Profile; no mutations.'],
  ['ST-24','P1-16','actual notification entry empty back and profile',6,'Actual Profile notification icon -> empty center with encoded returnTo -> actual Back to Profile -> reenter -> Profile CTA -> actual Profile; no mutations.'],
  ['ST-15','P1-07','actual map entry permission fallback retry',9,'Actual Home vet shortcut -> denied location -> actual list fallback with returned clinic -> map current-location retry -> exact coordinates and clinic ready.'],
  ['ST-15','P1-09','actual map entry permission fallback retry',9,'Actual Vet List map entry reuses dataset without GPS -> current-location control denied -> actual list fallback -> map current-location retry -> exact coordinates and clinic ready.'],
];
export const names=s=>[1,1.3,2].map(x=>`D116 R18 ${s[0]} ${s[1]} text${x.toFixed(1)} ${s[2]}`);
const key=r=>`${r.state_id}/${r.family_id}/${r.phase}`;
const write=(p,d)=>fs.writeFileSync(path.join(ROOT,p),JSON.stringify(d,null,2)+'\n',{flag:'wx'});

export function validate(d){
  assert.equal(d.day,116);assert.equal(d.kind,'PROGRESS_NOT_EXIT');assert.equal(d.decision,'BLOCKED');
  assert.equal(d.next_day_started,false);assert.equal(d.native,'NOT_RUN');assert.equal(d.review,'SELF_CHECK');
  assert.match(d.source_fingerprint,/^[a-f0-9]{64}$/);assert.deepEqual(d.delta,TESTS);assert.deepEqual(d.production_delta,[]);
  assert.equal(d.rows.length,150);assert.equal(new Set(d.rows.map(key)).size,150);assert.deepEqual(d.rows.map(key).sort(),d.original_identity.slice().sort());
  assert.deepEqual(counts(d.rows),{total:150,tested:119,not_applicable_verified:5,review_required:25,reconciliation_required:1});
  assert.equal(d.open,26);assert.equal(d.new_bindings.length,4);
  for(const s of SPECS){
    const b=d.new_bindings.find(x=>x.state_id===s[0]&&x.family_id===s[1]);assert(b);assert.equal(b.execution,'PASS');assert.equal(b.basis_verified,true);
    assert.equal(b.source_fingerprint,d.source_fingerprint);assert.deepEqual(b.test_names,names(s));assert.equal(b.outcome,s[4]);assert.equal(b.capture_count,s[3]);
    const r=d.rows.find(x=>x.state_id===s[0]&&x.family_id===s[1]);assert.equal(r.status,'TESTED');assert.equal(r.proof.source_fingerprint,d.source_fingerprint);
    for(const n of names(s)){assert(d.focused.passed.includes(n));assert(d.affected.passed.includes(n));assert(d.full.passed.includes(n));}
  }
  assert.equal(new Set(d.focused.passed).size,12);assert.equal(d.focused.passed.length,12);assert.deepEqual(d.focused.skipped,[]);
  assert.equal(d.full.passed.length,1213);assert.equal(new Set(d.full.passed).size,1213);
  assert.deepEqual(d.full.skipped,['production logout revokes refresh and access tokens across sessions']);
  assert.deepEqual(d.full.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);
  assert.equal(d.full_exit,0);assert.equal(d.analyze_exit,0);assert.equal(d.build_exit,0);assert.equal(d.build_reuse.production_and_inputs_unchanged,true);
  assert.equal(d.build_reuse.apk.sha256,'042d1e3a445b13af56da0c88729da51dfe3ce296267955ee25ea1130903367ca');
  assert.equal(d.capture_triplets,30);assert.equal(d.cleanup,'PASS');assert.equal(d.provenance,'PASS');
  assert.equal(d.historical_receipts_require_final_equivalence,true);assert.equal(d.final_visual_equivalence,'PENDING');
  return{decision:'PASS',scope:'R18 four widget owner-entry bindings only',day_acceptance:'BLOCKED'};
}

export function publish(checkpoint){
  const baseline=read(`${OUT}/baseline.json`);baseline.protected.forEach(verifyArtifact);verifyArtifact(baseline.predecessor);
  const files=inventory(),source_fingerprint=fingerprint(files),old=new Map(baseline.files.map(x=>[x.path,x.sha256]));
  const delta=files.filter(x=>old.get(x.path)!==x.sha256).map(x=>x.path).sort();assert.deepEqual(delta,TESTS);assert.equal(files.length,708);
  assert(baseline.files.every(f=>files.some(x=>x.path===f.path&&x.sha256===f.sha256)));
  const command=n=>{const r=read(`${OUT}/${n}.result.json`);assert.equal(r.exit_code,0);assert(r.finished_at);return{r,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${OUT}/${n}.${s}`))}};
  const focused=command('owner-final-r18'),affected=command('affected-r18'),full=command('full-final-r18');
  const parsed=c=>parse(fs.readFileSync(c.r.stdout,'utf8'),c.r.exit_code);
  command('analyze-final-r18');command('validator-current-r18');
  const captures=fs.readdirSync(path.join(ROOT,OUT,'captures-final-source')).filter(n=>n.endsWith('.json')).map(n=>{
    const name=`${OUT}/captures-final-source/${n}`,c=read(name),stem=name.slice(0,-5),png=ref(stem+'.png');assert.equal(c.width,320);assert.equal(c.height,568);
    assert.equal(c.capture_strategy,'app-root-overlay-composite');assert.equal(c.bytes,png.bytes);assert(parsed(focused).passed.includes(c.test));
    return{test:c.test,pins:[ref(name),png,ref(stem+'.semantics.txt')]};
  });
  const matrix=structuredClone(read(`${PREV}/state-application-matrix.json`)),original_identity=matrix.rows.map(key),contract=read('output-evidence/ui-v033-v034-runtime/day-116/run-20261013-r1/contract.json');
  const new_bindings=SPECS.map(s=>{
    const row=matrix.rows.find(x=>x.state_id===s[0]&&x.family_id===s[1]);assert.equal(row.status,'REVIEW_REQUIRED');
    const media=captures.filter(x=>names(s).includes(x.test));
    const proof={state_id:s[0],family_id:s[1],execution:'PASS',basis_verified:true,basis:contract.rows.find(x=>x.id===s[0]).basis,source_fingerprint,test_names:names(s),capture_count:media.length,outcome:s[4],scope:'WIDGET_PRODUCTION_SCREENS_SCOPED_ROUTER_DECLARED_API_LOCATION_MAP_DOUBLES'};
    Object.assign(row,{status:'TESTED',reason:s[4],proof,evidence:[...media.flatMap(x=>x.pins),...focused.pins,...full.pins,...TESTS.map(ref)]});return proof;
  });
  const gate=read('docs/management/gates/D116-PROGRESS-20261015-R16.json');verifyArtifact(gate.apk);
  assert.equal(read(`${gate.apk.path.slice(0,gate.apk.path.lastIndexOf('/'))}/build-r16.result.json`).exit_code,0);
  const build_reuse={production_and_inputs_unchanged:true,protected_file_count:baseline.protected.length,apk:gate.apk,build_command:ref('output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r16/build-r16.result.json'),basis:'Only two new widget test files; every baseline production/build input byte unchanged.'};
  const raw=execFileSync('powershell',['-NoProfile','-Command',"@(Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'flutter_tester.exe') -or ($_.Name -eq 'dart.exe' -and $_.CommandLine -match 'PawMate') } | Select-Object ProcessId,Name,CreationDate) | ConvertTo-Json -Compress"],{encoding:'utf8'});
  const processes=raw.trim()?JSON.parse(raw):[];assert.deepEqual(Array.isArray(processes)?processes:[processes],[]);
  write(`${OUT}/cleanup.json`,{at:new Date().toISOString(),decision:'PASS',source_fingerprint,owned_runtime_processes:[],scope:'Local widget/analyze/Node tests only; no emulator, external fixtures, services, aliases or system settings created.'});
  const d={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',source_fingerprint,delta,production_delta:[],rows:matrix.rows,original_identity,new_bindings,open:26,focused:parsed(focused),affected:parsed(affected),full:parsed(full),full_exit:0,analyze_exit:0,build_exit:0,build_reuse,capture_triplets:captures.length,cleanup:'PASS',provenance:'PASS',historical_receipts_require_final_equivalence:true,final_visual_equivalence:'PENDING'};
  const validation=validate(d);matrix.counts=counts(matrix.rows);matrix.current_source_fingerprint=source_fingerprint;matrix.historical_receipts_require_final_equivalence=true;
  fs.copyFileSync(path.join(ROOT,'mobile/coverage/lcov.info'),path.join(ROOT,OUT,'lcov.info'),fs.constants.COPYFILE_EXCL);
  const da=fs.readFileSync(path.join(ROOT,OUT,'lcov.info'),'utf8').split(/\r?\n/).filter(l=>l.startsWith('DA:'));
  const coverage={hit:da.filter(l=>Number(l.split(',')[1])>0).length,total:da.length};coverage.percent=coverage.hit/coverage.total*100;
  write(`${OUT}/source.json`,{files,source_fingerprint,delta});write(`${OUT}/state-application-matrix.json`,matrix);write(`${OUT}/progress.json`,d);write(`${OUT}/progress-validation.json`,validation);write(`${OUT}/coverage.json`,coverage);
  const report='docs/qa/day116/DAY116_CONTINUATION_20261015_R18.md';assert(/^Knowledge log\/knowledge_[0-9_-]+\.md$/.test(checkpoint));
  for(const name of [report,checkpoint]){const t=fs.readFileSync(path.join(ROOT,name),'utf8');assert(!t.includes('TODO:'));for(const m of t.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));}
  const artifacts=fs.readdirSync(path.join(ROOT,OUT),{recursive:true}).filter(n=>fs.statSync(path.join(ROOT,OUT,n)).isFile()&&!/^publication[^/\\]*\./.test(n)).map(n=>ref(`${OUT}/${n.replaceAll('\\','/')}`));
  artifacts.push(...[...TESTS,report,checkpoint,'scripts/qa/day116/entry-progress-r18.mjs','scripts/qa/day116/entry-progress-r18.test.mjs','scripts/qa/day116/entry-baseline-r18.mjs'].map(ref),gate.apk,build_reuse.build_command);
  artifacts.forEach(verifyArtifact);write(`${OUT}/manifest.json`,{source_fingerprint,accepted_capture_folders:['captures-final-source'],artifacts});
  const gatePath='docs/management/gates/D116-PROGRESS-20261015-R18.json';write(gatePath,{day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',source_fingerprint,counts:counts(matrix.rows),open_binding_count:26,new_tested_bindings:4,full:{passed:d.full.passed.length,skipped:d.full.skipped},analyze_exit:0,build_exit:0,build_reuse,coverage,next_day_started:false,native:'NOT_RUN',review:'SELF_CHECK',final_visual_equivalence:'PENDING',report:ref(report),checkpoint:ref(checkpoint),manifest:ref(`${OUT}/manifest.json`)});
  const stable=[...artifacts,ref(`${OUT}/manifest.json`),ref(gatePath),ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md')];stable.forEach(verifyArtifact);
  assert.equal(fingerprint(inventory()),source_fingerprint);write(`${OUT}/publication-seal.json`,{at:new Date().toISOString(),decision:'PASS',day_acceptance:'BLOCKED',source_fingerprint,stable_files:stable});
  console.log(JSON.stringify({publication:'PASS',counts:counts(matrix.rows),open:26,source_fingerprint,focused:d.focused.passed.length,affected:d.affected.passed.length,full:d.full.passed.length,coverage,pins:stable.length}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)&&process.argv[2]==='publish')publish(process.argv[3]);
