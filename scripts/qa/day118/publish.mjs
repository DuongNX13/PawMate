import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {OUT} from './baseline.mjs';
import {write,verifySources} from './validate.mjs';

const GATE='docs/management/gates/D118-EXIT-20261019.json';
const REPORT='docs/qa/day118/DAY118_RESPONSIVE_MAIN_REPORT_20261019.md';
const DOCS=['docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'];
if(process.argv[2]==='gate118'){
  verifySources();
  const a=read(`${OUT}/acceptance-validation.json`);
  for(const n of ['acceptance','provenance','cleanup'])assert.equal(read(`${OUT}/${n}-validation.json`).decision,'PASS');
  assert.equal(a.default_rows,51);assert.equal(a.targeted_passed,72);assert.equal(a.next_day_started,false);
  const data={day:118,decision:'PASS',gate:'FULL_RESPONSIVE_MAIN',at:new Date().toISOString(),source_fingerprint:a.source_fingerprint,
    scope:'17 main-screen families at360x800,390x844,430x932; widget/API/map/clock doubles',families:17,viewport_rows:51,targeted_passed:72,
    full_passed:a.full_passed,existing_skip:a.existing_skip,coverage:a.coverage,production_files_changed:3,
    dependency:ref('docs/management/gates/D117-S0-STATES-20261019.json'),
    artifacts:Object.fromEntries(['responsive-matrix.json','source-final-r2.json','acceptance-validation.json','provenance-validation.json','cleanup-validation.json','visual-review.json'].map(n=>[n,ref(`${OUT}/${n}`)])),
    report:ref(REPORT),review:'SELF_CHECK',native:'NOT_RUN',open_defects_in_scope:0,next_day_started:false,
    limits:['One preexisting backend logout integration skip is not PASS','Simulated IME/insets and declared API/map/clock doubles do not prove native Android/iOS/TalkBack/GPS or live backend','No new backend/dependency/security/CI audit or release approval; no Day119 execution']};
  fs.writeFileSync(path.join(ROOT,GATE),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({day:118,decision:data.decision,full:data.full_passed,coverage:data.coverage.percent}));
}
if(process.argv[2]==='seal118'){
  const {source}=verifySources();assert.equal(read(GATE).decision,'PASS');
  const walk=p=>fs.readdirSync(path.join(ROOT,p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${p}/${e.name}`):[ref(`${p}/${e.name}`)]);
  const files=[...walk(OUT),...walk('scripts/qa/day118'),...walk('docs/qa/day118'),...DOCS.map(ref),ref(GATE),ref('output-evidence/ui-v033-v034-runtime/day-117/run-20261019-r1/publication-seal.json')];
  files.forEach(verifyArtifact);
  // Two independent reads after all run writers have exited: no partial manifest.
  await new Promise(resolve=>setTimeout(resolve,200));files.forEach(verifyArtifact);
  write('publication-seal.json',{day:118,decision:'PASS',at:new Date().toISOString(),source_fingerprint:source.fingerprint,stable_files:files});
  read(`${OUT}/publication-seal.json`).stable_files.forEach(verifyArtifact);
  console.log(JSON.stringify({publication:'PASS',pins:files.length}));
}
