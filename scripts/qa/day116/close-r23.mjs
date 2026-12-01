import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
import {OUT,assemble,write} from './final-assembly-r23.mjs';
import {provenance} from './final-support-r23.mjs';
import {validateAcceptance,validateProvenance} from './final-validation-r23.mjs';

const at=()=>new Date().toISOString();
const allFiles=p=>fs.readdirSync(path.join(ROOT,p),{withFileTypes:true}).flatMap(e=>
  e.isDirectory()?allFiles(`${p}/${e.name}`):[ref(`${p}/${e.name}`)]);
const copy=(from,to)=>fs.copyFileSync(path.join(ROOT,from),path.join(ROOT,OUT,to),fs.constants.COPYFILE_EXCL);
const gate='docs/management/gates/D116-EXIT-20261019.json';
const report='docs/qa/day116/DAY116_CLOSURE_REPORT_20261019_R23.md';

if(process.argv[2]==='validate') {
  const cleanup=read(`${OUT}/cleanup-observation.json`);
  assert.equal(cleanup.decision,'PASS');
  assert(Date.parse(cleanup.at)>=Date.parse(read(`${OUT}/full-lint-final-r23.result.json`).finished_at));
  assert.equal(cleanup.owned_processes.length,0);
  assert(cleanup.completed_processes.length>0);
  const hits=[];
  for(const n of fs.readdirSync(path.join(ROOT,OUT)).filter(n=>/\.(stdout|stderr)\.log$/.test(n))) {
    const s=fs.readFileSync(path.join(ROOT,OUT,n),'utf8');
    for(const [kind,re] of [['private-key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
      ['jwt-like',/eyJ[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}/g],
      ['secret-key',/(?:sb_secret_|sk_live_)[a-zA-Z0-9_-]{20,}/g]]) {
      const count=[...s.matchAll(re)].length;if(count)hits.push({file:n,kind,count});
    }
  }
  write('secret-pattern-scan.json',{at:at(),hits,scope:'Root command logs after writers exited; deterministic secret patterns only, not comprehensive PII/security review. No raw upload performed.'});
  assert.equal(hits.length,0,'Potential secrets require review');
  assemble();
  const d=read(`${OUT}/acceptance-candidate.json`);
  assert.equal(d.source_fingerprint,fingerprint(inventory()));
  assert.equal(new Set(d.full.passed.map(t=>`${t.source}:${t.name}`)).size,d.full.passed.length);
  const acceptance=validateAcceptance(d,verifyArtifact);
  copy('mobile/build/app/outputs/flutter-apk/app-debug.apk','app-debug-final.apk');
  copy('mobile/coverage/lcov.info','lcov-final.info');
  const media=allFiles(OUT);
  media.forEach(verifyArtifact);
  write('frozen-inputs.json',{at:at(),files:media,limits:'Two byte/hash reads after test/build writers completed; not an operating-system immutable flag.'});
  const p=provenance(cleanup);
  media.forEach(verifyArtifact);
  p.files.forEach(verifyArtifact);
  p.stability_rechecked=true;
  const validated=validateProvenance(p,verifyArtifact);
  write('provenance-candidate.json',p);
  write('acceptance-validation.json',{...acceptance,at:at(),candidate:ref(`${OUT}/acceptance-candidate.json`),full_passed:d.full.passed.length,coverage:d.quality.coverage,source_fingerprint:d.source_fingerprint});
  write('provenance-validation.json',{...validated,at:at(),candidate:ref(`${OUT}/provenance-candidate.json`),protected:p.protected.length,preimages:p.preimages.length,production_delta:p.production_delta});
  write('cleanup-validation.json',{decision:'PASS',at:at(),observation:ref(`${OUT}/cleanup-observation.json`),scope:'Only locally owned test/build processes; no emulator/cloud fixtures or settings were created/changed.'});
  console.log(JSON.stringify({acceptance,provenance:validated,full:d.full.passed.length,coverage:d.quality.coverage.percent}));
}

if(process.argv[2]==='gate') {
  for(const n of ['acceptance','provenance','cleanup'])assert.equal(read(`${OUT}/${n}-validation.json`).decision,'PASS');
  const d=read(`${OUT}/acceptance-candidate.json`);
  validateAcceptance(d,verifyArtifact);
  validateProvenance(read(`${OUT}/provenance-candidate.json`),verifyArtifact);
  const body={day:116,decision:'PASS',at:at(),scope:'Contextual state and recovery widget-owner acceptance; approved bounded deviations',
    source_fingerprint:d.source_fingerprint,source_count:inventory().length,
    applications:{total:150,tested:d.rows.filter(r=>r.status==='TESTED').length,not_applicable:d.rows.filter(r=>r.status==='NOT_APPLICABLE_VERIFIED').length},references:36,
    quality:{full_passed:d.full.passed.length,skipped:d.full.skipped,skip_reasons:d.full.skip_reasons,coverage:d.quality.coverage,analyze:0,build:0,node:read(`${OUT}/node-current-r23.result.json`).exit_code},
    artifacts:Object.fromEntries(['acceptance-validation.json','provenance-validation.json','cleanup-validation.json','source-final.json','closure-dispositions-final.json','capture-source-equivalence-final.json','visual-review-final.json','app-debug-final.apk','lcov-final.info'].map(n=>[n,ref(`${OUT}/${n}`)])),
    report:ref(report),dependency:ref('docs/management/gates/D115-EXIT-20261013.json'),review:'SELF_CHECK',native:'NOT_RUN',
    limits:['One pre-existing backend logout integration skip is explicitly outside this widget acceptance lane, not PASS.','No live API/database, system permission, TalkBack, iOS, cross-platform or release approval claim.','No fresh dependency/security/complexity audit or CI execution; dependencies and protected inputs unchanged.','Historical failed/stopped runs remain immutable; acceptance uses current replacement obligations and final full run.'],
    next_day:{day:117,status:'READY_NOT_STARTED'}};
  fs.writeFileSync(path.join(ROOT,gate),JSON.stringify(body,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({gate,decision:body.decision,applications:body.applications}));
}

if(process.argv[2]==='seal') {
  const g=read(gate);assert.equal(g.decision,'PASS');
  assert.equal(fingerprint(inventory()),g.source_fingerprint);
  const current=allFiles(OUT);
  current.forEach(verifyArtifact);
  const docs=[gate,report,'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'];
  const files=[...current,...docs.map(ref),...allFiles('scripts/qa/day116')];
  files.forEach(verifyArtifact);
  write('publication-seal.json',{day:116,decision:'PASS',at:at(),source_fingerprint:g.source_fingerprint,stable_files:files,limits:'Historical publication snapshot. Future authorized Day117 status edits must preserve exact current document preimages.'});
  read(`${OUT}/publication-seal.json`).stable_files.forEach(verifyArtifact);
  console.log(JSON.stringify({publication:'PASS',pins:files.length}));
}
