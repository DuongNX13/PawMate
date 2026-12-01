import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
import {CLOSURE,PRODUCT} from './closure.mjs';
const GATE='docs/management/gates/D116-PROGRESS-20261014-R9.json';
const SEAL=`${CLOSURE}/r9-publication-seal.json`,FOLDER=`${CLOSURE}/progress-w3`;

// Publication integrity is not acceptance of the Day.
export function validateProgress(g) {
  assert.equal(g.day,116);assert.equal(g.kind,'PROGRESS_NOT_EXIT');assert.equal(g.decision,'BLOCKED');
  assert.equal(g.next_day_started,false);assert.match(g.source_fingerprint,/^[a-f0-9]{64}$/);
  assert.deepEqual(g.counts,{total:150,tested:85,not_applicable_verified:5,review_required:59,reconciliation_required:1});
  assert.equal(g.open_binding_count,60);assert.deepEqual(g.defects,['D116-P02']);
  assert.equal(g.quality.full.exit_code,1);assert.equal(g.quality.full.passed,1005);
  assert.deepEqual(g.quality.full.failed,['D116 C05 actual Rescue nav glyphs at 320 text1.3']);
  assert.equal(g.quality.full.skipped.length,1);
  assert.equal(g.quality.analyze.exit_code,0);assert.equal(g.quality.build.exit_code,0);
  assert.equal(g.native,'NOT_RUN');assert.equal(g.review,'SELF_CHECK');
  assert.deepEqual(g.production_allowlist,[PRODUCT]);assert.equal(g.nav_fix_authority,'NOT_APPROVED');
  for(const k of ['acceptance','provenance','cleanup','report','defect_report','checkpoint','apk']) {
    assert.equal(typeof g[k]?.path,'string');assert.match(g[k].sha256,/^[a-f0-9]{64}$/);
    assert(Number.isSafeInteger(g[k].bytes)&&g[k].bytes>0);
  }
  return {decision:'PASS',scope:'Publication shape/integrity only',day_acceptance:'BLOCKED'};
}
function verifySources() {
  const baseline=read(`${CLOSURE}/baseline.json`),source=read(`${FOLDER}/source.json`);
  baseline.protected.forEach(verifyArtifact);verifyArtifact(baseline.prior_gate);
  assert.equal(fingerprint(inventory()),source.fingerprint,'Source changed since execution');
  source.files.forEach(verifyArtifact);read(`${FOLDER}/pins.json`).files.forEach(verifyArtifact);
  baseline.backup_files.forEach(b=>verifyArtifact(b.copy));return {baseline,source};
}
function command(name) {
  const value=read(`${CLOSURE}/${name}.result.json`);
  assert.equal(typeof value.exit_code,'number');assert(value.finished_at);
  assert(Number.isFinite(Date.parse(value.finished_at))&&Date.parse(value.finished_at)>=Date.parse(value.started_at));
  return {value,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${CLOSURE}/${name}.${s}`))};
}
function links(file) {
  const text=fs.readFileSync(path.join(ROOT,file),'utf8');
  for(const m of text.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]),`Missing link ${m[1]}`);
  assert(!/TODO:/.test(text),`Incomplete checkpoint ${file}`);
}
function activeWriters() {
  const script=`$p=Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne ${process.pid} -and $_.Name -in @('dart.exe','flutter.exe','java.exe','node.exe','adb.exe','emulator.exe') -and $_.CommandLine -match 'day116|day-116|closure-20261014-r9|D:/mp/PawMate|D:\\\\mp\\\\PawMate' }; @($p | Select-Object ProcessId,Name,CreationDate) | ConvertTo-Json -Compress`;
  const out=execFileSync('powershell.exe',['-NoProfile','-Command',script],{encoding:'utf8'}).trim();
  return out?JSON.parse(out):[];
}
export function publish() {
  assert(!fs.existsSync(path.join(ROOT,GATE))&&!fs.existsSync(path.join(ROOT,SEAL)),'No historical overwrite');
  const {baseline,source}=verifySources();
  const full=command('full-final-r9'),analyze=command('analyze-final-r9'),build=command('build-current-r9'),node=command('bounded-validator-final-r9'),publication=command('publication-validator-r9');
  assert.equal(full.value.exit_code,1);[analyze,build,node,publication].forEach(r=>assert.equal(r.value.exit_code,0));
  assert(fs.readFileSync(publication.value.stdout,'utf8').includes('pass 43'));
  const acceptance=read(`${FOLDER}/acceptance-validation.json`),quality=read(`${FOLDER}/quality.json`);
  assert.equal(acceptance.decision,'BLOCKED');
  for(const n of ['provenance','cleanup'])assert.equal(read(`${FOLDER}/${n}-validation.json`).decision,'PASS');
  const apk=ref(`${CLOSURE}/production-debug.apk`),compiled=ref('mobile/build/app/outputs/flutter-apk/app-debug.apk');
  assert.equal(apk.sha256,compiled.sha256);assert.equal(apk.bytes,compiled.bytes);
  const report='docs/qa/day116/DAY116_CONTINUATION_20261014_R9.md',defect='docs/qa/day116/D116_P02_RESCUE_NAV_TEXT130.md',checkpoint='Knowledge log/knowledge_14-19_14-10-2026.md';
  [report,defect,checkpoint].forEach(links);const writers=activeWriters();assert.equal(writers.length,0,'Active run writer');
  const gate={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',at:new Date().toISOString(),source_fingerprint:source.fingerprint,
    counts:acceptance.counts,open_binding_count:60,defects:['D116-P02'],next_day_started:false,production_allowlist:[PRODUCT],nav_fix_authority:'NOT_APPROVED',review:'SELF_CHECK',native:'NOT_RUN',
    acceptance:ref(`${FOLDER}/acceptance-validation.json`),provenance:ref(`${FOLDER}/provenance-validation.json`),cleanup:ref(`${FOLDER}/cleanup-validation.json`),
    report:ref(report),defect_report:ref(defect),checkpoint:ref(checkpoint),apk,
    quality:{full:quality.full,analyze:analyze.value,build:build.value,coverage:quality.coverage,node_validator_exit:node.value.exit_code,publication_validator_exit:publication.value.exit_code},
    limits:['85 receipts include80 historical receipts requiring final equivalence; not85 fresh R9 executions.','60 owner bindings open; nav is not the sole Day blocker.','No native/TalkBack/GPS/live tile/release proof.'],predecessor:baseline.prior_gate};
  const validation=validateProgress(gate);
  const records=[gate.acceptance,gate.provenance,gate.cleanup,gate.report,gate.defect_report,gate.checkpoint,gate.apk,...[full,analyze,build,node,publication].flatMap(r=>r.pins),
    ...['source.json','pins.json','state-application-matrix.json'].map(n=>ref(`${FOLDER}/${n}`)),
    ref('docs/qa/day116/DAY116_COMPLETION_PLAN_20261014.md'),ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'),
    ref('scripts/qa/day116/closure-publication.mjs'),ref('scripts/qa/day116/closure-publication.test.mjs'),baseline.prior_gate];
  records.forEach(verifyArtifact);fs.writeFileSync(path.join(ROOT,GATE),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
  records.push(ref(GATE));records.forEach(verifyArtifact);
  fs.writeFileSync(path.join(ROOT,SEAL),JSON.stringify({decision:validation.decision,scope:validation.scope,day_acceptance:'BLOCKED',at:new Date().toISOString(),
    source_fingerprint:source.fingerprint,active_owned_writers:writers,apk_build_copy_equal:true,stable_files:records,protected_count:baseline.protected.length,historical_gate_unchanged:true,next_day_started:false},null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({publication:'PASS',day116:'BLOCKED',gate:GATE,seal:SEAL,apk_sha256:apk.sha256,open_bindings:60}));
}
export function verify() {
  verifySources();const g=read(GATE),s=read(SEAL),v=validateProgress(g);
  assert.equal(s.day_acceptance,'BLOCKED');assert.equal(s.next_day_started,false);
  s.stable_files.forEach(verifyArtifact);assert.equal(activeWriters().length,0);
  console.log(JSON.stringify({...v,stable_files:s.stable_files.length,gate:GATE}));
}
if(process.argv[2]==='publish')publish();
if(process.argv[2]==='verify')verify();
