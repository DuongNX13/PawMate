import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from './evidence.mjs';
import {OUT} from './navigation-closure.mjs';
import {validateProgress} from './navigation-progress.mjs';
const GATE='docs/management/gates/D116-PROGRESS-20261014-R10.json';
const SEAL=`${OUT}/r10-publication-seal.json`;
function sources() {
  const s=read(`${OUT}/progress/source.json`),b=read(`${OUT}/baseline.json`);
  assert.equal(fingerprint(inventory()),s.source_fingerprint);
  s.files.forEach(verifyArtifact);b.protected.forEach(verifyArtifact);
  verifyArtifact(b.predecessor);verifyArtifact(b.predecessor_seal);
  read(`${OUT}/progress/pins.json`).files.forEach(verifyArtifact);
  return {s,b};
}
function verifyLinks(file) {
  const raw=fs.readFileSync(path.join(ROOT,file),'utf8');assert(!raw.includes('TODO:'));
  for(const m of raw.matchAll(/\]\(<([A-Z]:\/[^>]+)>\)/g))assert(fs.existsSync(m[1]));
}
function write(file,data) {fs.writeFileSync(path.join(ROOT,file),JSON.stringify(data,null,2)+'\n',{flag:'wx'});}
if(process.argv[2]==='seal') {
  assert(!fs.existsSync(path.join(ROOT,GATE))&&!fs.existsSync(path.join(ROOT,SEAL)));
  const {s,b}=sources(),proof=read(`${OUT}/progress/proof.json`);validateProgress(proof);
  const report='docs/qa/day116/DAY116_CONTINUATION_20261014_R10.md';
  const checkpoint='Knowledge log/knowledge_09-37_15-10-2026.md';[report,checkpoint].forEach(verifyLinks);
  const gate={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',at:new Date().toISOString(),
    source_fingerprint:s.source_fingerprint,counts:proof.counts,open_binding_count:52,next_day_started:false,
    defect_closed:'D116-P02_WITH_RED_GREEN',review:'SELF_CHECK',native:'NOT_RUN',
    proof:ref(`${OUT}/progress/proof.json`),acceptance:ref(`${OUT}/progress/acceptance-validation.json`),
    provenance:ref(`${OUT}/progress/provenance-validation.json`),cleanup:ref(`${OUT}/progress/cleanup-validation.json`),
    report:ref(report),checkpoint:ref(checkpoint),apk:read(`${OUT}/progress/apk.json`).copy,
    predecessor:b.predecessor,limits:['52 owner bindings remain; historical visual media not recaptured.','No native/cloud/backend execution proof.']};
  assert.equal(read(gate.acceptance.path).decision,'BLOCKED');
  const records=[...['proof','acceptance','provenance','cleanup','report','checkpoint','apk','predecessor'].map(k=>gate[k]),
    ...fs.readdirSync(path.join(ROOT,OUT,'progress')).map(n=>ref(`${OUT}/progress/${n}`)),
    ref('docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'),ref('scripts/qa/day116/navigation-publication.mjs'),
    ref(`${OUT}/historical-validator-correction.json`)];records.forEach(verifyArtifact);
  write(GATE,gate);records.push(ref(GATE));records.forEach(verifyArtifact);
  write(SEAL,{decision:'PASS',scope:'Progress publication integrity, NOT Day acceptance',day_acceptance:'BLOCKED',
    at:new Date().toISOString(),source_fingerprint:s.source_fingerprint,stable_files:records,next_day_started:false});
  console.log(JSON.stringify({publication:'PASS',day116:'BLOCKED',gate:GATE,seal:SEAL,stable_files:records.length}));
}
if(process.argv[2]==='verify') {
  sources();const seal=read(SEAL);seal.stable_files.forEach(verifyArtifact);
  assert.equal(read(GATE).decision,'BLOCKED');assert.equal(seal.next_day_started,false);
  console.log(JSON.stringify({publication:'PASS',day116:'BLOCKED',stable_files:seal.stable_files.length}));
}
