import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint,REQUIRED} from '../day116/evidence.mjs';
export const OUT='output-evidence/ui-v033-v034-runtime/day-117/run-20261019-r1';
const D116='output-evidence/ui-v033-v034-runtime/day-116/closure-20261019-r23';
const HARNESS='harness-exit-r1';
export const write=(n,v)=>fs.writeFileSync(path.join(ROOT,OUT,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const DOCS=['docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'];
export function parseExecution(receipt,stdout) {
  assert.equal(receipt.exit_code,0);
  const events=stdout.split(/\r?\n/).flatMap(l=>{try{return[JSON.parse(l)]}catch{return[]}});
  assert.equal(events.at(-1)?.type,'done');assert.equal(events.at(-1)?.success,true);
  assert(!events.some(e=>e.type==='error'));
  const suites=new Map(events.filter(e=>e.type==='suite').map(e=>[e.suite.id,e.suite.path]));
  const tests=events.filter(e=>e.type==='testStart'&&!/^(loading |\()/.test(e.test.name)).map(e=>{
    const done=events.filter(d=>d.type==='testDone'&&d.testID===e.test.id);
    assert.equal(done.length,1);assert.equal(done[0].result,'success');
    const source=suites.get(e.test.suiteID).replaceAll('\\','/').replace('D:/mp/PawMate/','').replace(ROOT.replaceAll('\\','/')+'/','');
    assert(source.startsWith('mobile/test/'));
    return {name:e.test.name,source,skipped:done[0].skipped};
  });
  assert.equal(new Set(tests.map(t=>`${t.source}:${t.name}`)).size,tests.length);
  return tests;
}
export function validateCoverage(previous,tests) {
  assert.equal(previous.references.length,36);
  assert.deepEqual(previous.references.map(r=>r.id).sort(),[...REQUIRED].sort());
  const prove=p=>{assert(p.tests.length);for(const t of p.tests)assert(tests.some(x=>x.source===t.source&&x.name===t.name&&!x.skipped),`Required named retest missing: ${t.name}`);};
  previous.references.forEach(r=>prove(r.current_proof));
  assert.equal(previous.rows.length,150);
  assert.equal(new Set(previous.rows.map(r=>`${r.state_id}/${r.family_id}/${r.phase}`)).size,150);
  for(const r of previous.rows)if(r.status==='TESTED')prove(r.current_proof);else assert.equal(r.status,'NOT_APPLICABLE_VERIFIED');
  for(const k of ['C03','C04','C05'])prove(previous.additional[k]);
  return {references:36,applications:150,tested:previous.rows.filter(r=>r.status==='TESTED').length,not_applicable:previous.rows.filter(r=>r.status==='NOT_APPLICABLE_VERIFIED').length};
}
export function verifyBaseline(){
  const b=read(`${OUT}/baseline.json`);
  assert.equal(fingerprint(inventory()),b.source_fingerprint,'Source drift in no-product-change lane');
  for(const p of b.historical_publication){
    const backup=b.docs.find(d=>d.original.path===p.path);
    if(backup){assert.equal(backup.snapshot.sha256,p.sha256);verifyArtifact(backup.snapshot);}else verifyArtifact(p);
  }
  b.files.forEach(verifyArtifact);
  const previous=read(`${D116}/acceptance-candidate.json`);
  for(const r of previous.rows.filter(r=>r.status==='NOT_APPLICABLE_VERIFIED')) {
    for(const p of [r.disposition.srs.workbook,r.disposition.source,r.disposition.route])verifyArtifact(p);
  }
  return b;
}
if(process.argv[2]==='entry117'){
  assert(!fs.existsSync(path.join(ROOT,OUT)),'Fresh Day117 root required');
  const gate=read('docs/management/gates/D116-EXIT-20261019.json');assert.equal(gate.decision,'PASS');
  const seal=read(`${D116}/publication-seal.json`);seal.stable_files.forEach(verifyArtifact);
  const files=inventory(),fp=fingerprint(files);assert.equal(fp,gate.source_fingerprint);
  fs.mkdirSync(path.join(ROOT,OUT),{recursive:true});
  const docs=DOCS.map(p=>{const dest=`${OUT}/before/${path.basename(p)}`;fs.mkdirSync(path.dirname(path.join(ROOT,dest)),{recursive:true});fs.copyFileSync(path.join(ROOT,p),path.join(ROOT,dest),fs.constants.COPYFILE_EXCL);return{original:ref(p),snapshot:ref(dest)};});
  const suites=[...new Set(fs.readdirSync(path.join(ROOT,D116)).filter(n=>/^fresh-\d+-r23.result.json$/.test(n)&&!['fresh-32-r23.result.json','fresh-41-r23.result.json'].includes(n)).map(n=>read(`${D116}/${n}`)).filter(r=>r.exit_code===0).map(r=>`mobile/${r.command.find(a=>a.startsWith('test/'))}`))];
  const previous=read(`${D116}/acceptance-candidate.json`);
  for(const r of [...previous.references,...previous.rows.filter(r=>r.status==='TESTED')])for(const t of r.current_proof.tests)assert(suites.includes(t.source));
  write('baseline.json',{day:117,at:new Date().toISOString(),dependency:ref('docs/management/gates/D116-EXIT-20261019.json'),source_fingerprint:fp,files,docs,historical_publication:seal.stable_files,suites,
    scope:'Contextual State FIX/RETEST and S0; no-product-change reconciliation because all Day116 in-scope defects are closed.',production_writes:0,model_calls:0,cloud_calls:0,next_day_started:false});
  console.log(JSON.stringify({entry:'PASS',source:files.length,suites:suites.length,publication_pins:seal.stable_files.length}));
}
if(process.argv[2]==='accept'){
  const b=verifyBaseline(),r=read(`${OUT}/state-affected-retest-r1.result.json`);
  assert.equal(read(`${OUT}/${HARNESS}.result.json`).exit_code,0,'Harness tests must pass');
  const tests=parseExecution(r,fs.readFileSync(r.stdout,'utf8'));
  assert.equal(tests.filter(t=>t.skipped).length,0,'No targeted suite skips allowed');
  const previous=read(`${D116}/acceptance-candidate.json`),counts=validateCoverage(previous,tests);
  const cleanup=read(`${OUT}/cleanup-observation.json`);assert.equal(cleanup.decision,'PASS');assert.equal(cleanup.owned_processes.length,0);
  assert(Date.parse(cleanup.at)>=Date.parse(r.finished_at));
  for(const n of ['acceptance','provenance','cleanup']){assert.equal(read(`${D116}/${n}-validation.json`).decision,'PASS');}
  const rows=previous.references.map(x=>({id:x.id,owner:x.owner,trigger:x.trigger,expected:x.expected,execution:'PASS',source_fingerprint:b.source_fingerprint,
    tests:x.current_proof.tests.map(t=>({name:t.name,source:ref(t.source)})),receipt:ref(`${OUT}/state-affected-retest-r1.result.json`),
    visual:{kind:'REUSED_BYTE_IDENTICAL_SOURCE',basis:ref(`${D116}/capture-source-equivalence-final.json`),captures:x.current_proof.captures}}));
  write('state-matrix.json',{day:117,source_fingerprint:b.source_fingerprint,rows,additional:previous.additional,applications:counts,tests,limits:'Fresh named behavioral retest; Day116 captures and full/analyze/build reused only after complete source-byte equality. No new rendering/native proof claimed.'});
  write('acceptance-validation.json',{day:117,decision:'PASS',at:new Date().toISOString(),gate:'S0-STATES',...counts,targeted_passed:tests.length,skipped:0,p0_p1:0,open_defects:0,production_delta:0,review:'SELF_CHECK',native:'NOT_RUN',source_fingerprint:b.source_fingerprint,
    matrix:ref(`${OUT}/state-matrix.json`),receipt:ref(`${OUT}/state-affected-retest-r1.result.json`),reused_quality:{source:ref(`${D116}/source-final.json`),acceptance:ref(`${D116}/acceptance-validation.json`),gate:b.dependency},next_day_started:false});
  write('provenance-validation.json',{decision:'PASS',at:new Date().toISOString(),source_fingerprint:b.source_fingerprint,unchanged_sources:b.files.length,historical_pins:b.historical_publication.length,docs_preimages:b.docs,production_delta:0,next_day_started:false});
  write('cleanup-validation.json',{decision:'PASS',at:new Date().toISOString(),observation:ref(`${OUT}/cleanup-observation.json`)});
  console.log(JSON.stringify({gate:'S0-STATES',decision:'PASS',...counts,targeted_passed:tests.length}));
}
if(process.argv[2]==='gate117'){
  verifyBaseline();
  for(const n of ['acceptance','provenance','cleanup'])assert.equal(read(`${OUT}/${n}-validation.json`).decision,'PASS');
  const a=read(`${OUT}/acceptance-validation.json`);
  assert.equal(a.references,36);assert.equal(a.applications,150);assert.equal(a.production_delta,0);assert.equal(a.open_defects,0);
  const data={day:117,decision:'PASS',gate:'S0-STATES',at:new Date().toISOString(),scope:'No-product-change reconciliation and fresh contextual-state/affected-owner retest',
    source_fingerprint:a.source_fingerprint,production_delta:0,references:36,applications:{total:150,tested:a.tested,not_applicable:a.not_applicable},
    targeted_passed:a.targeted_passed,targeted_skipped:0,p0_p1:0,open_defects:0,
    dependency:ref('docs/management/gates/D116-EXIT-20261019.json'),
    artifacts:Object.fromEntries(['state-matrix.json','acceptance-validation.json','provenance-validation.json','cleanup-validation.json',`${HARNESS}.result.json`,'state-affected-retest-r1.result.json'].map(n=>[n,ref(`${OUT}/${n}`)])),
    report:ref('docs/qa/day117/DAY117_S0_STATES_REPORT_20261019.md'),review:'SELF_CHECK',native:'NOT_RUN',
    limits:['Fresh targeted retest, not a new full-suite/analyze/build claim. Those artifacts remain Day116 with verified identical source.','One existing backend logout skip in inherited full suite remains outside widget lane and is not PASS.','Native responsiveness, TalkBack, platform permissions and iOS remain StageG; no release approval or new dependency/security/CI audit.'],next_day_started:false};
  fs.writeFileSync(path.join(ROOT,'docs/management/gates/D117-S0-STATES-20261019.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({day:117,gate:data.gate,decision:data.decision,targeted_passed:data.targeted_passed}));
}
if(process.argv[2]==='seal117'){
  verifyBaseline();
  const gate='docs/management/gates/D117-S0-STATES-20261019.json';assert.equal(read(gate).decision,'PASS');
  const walk=p=>fs.readdirSync(path.join(ROOT,p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${p}/${e.name}`):[ref(`${p}/${e.name}`)]);
  const files=[...walk(OUT),...walk('scripts/qa/day117'),...walk('docs/qa/day117'),...DOCS.map(ref),ref(gate),ref(`${D116}/publication-seal.json`)];
  files.forEach(verifyArtifact);
  write('publication-seal.json',{day:117,decision:'PASS',at:new Date().toISOString(),source_fingerprint:fingerprint(inventory()),stable_files:files});
  read(`${OUT}/publication-seal.json`).stable_files.forEach(verifyArtifact);
  console.log(JSON.stringify({publication:'PASS',pins:files.length}));
}
