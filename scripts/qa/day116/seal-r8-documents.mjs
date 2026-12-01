import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {REL,fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';

const evidence=`${REL}/product-defect-r8`;
const source=read(`${evidence}/source-final.json`);
assert.equal(fingerprint(inventory()),source.fingerprint);
const acceptance=read(`${evidence}/acceptance-validation.json`);
assert.equal(acceptance.decision,'BLOCKED');assert.equal(acceptance.next_day_started,false);
read(`${evidence}/provenance-validation.json`).stable_pins.forEach(verifyArtifact);
const docs=[
  'docs/qa/day116/DAY116_STATE_EXECUTION_REPORT.md',
  'docs/qa/day116/DAY116_DEFECT_LEDGER.md',
  'docs/qa/day116/D116_P01_MAP_LOCATION_RETRY_OCCLUSION.md',
  'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md',
  'docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md',
  'Knowledge log/knowledge_11-36_14-10-2026.md',
];
let links=0;
for(const p of docs) {
  const raw=fs.readFileSync(path.join(ROOT,p),'utf8');
  assert(raw.includes('D116-P01'),p);
  for(const match of raw.matchAll(/\]\(<([A-Za-z]:\/[^>]+)>\)/g)) {
    assert(fs.existsSync(match[1]),`Missing local artifact: ${match[1]}`);links++;
  }
  if(p.startsWith('Knowledge log/'))assert(!raw.includes('TODO'),'Checkpoint cannot remain a template');
}
const report=fs.readFileSync(path.join(ROOT,docs[0]),'utf8');
assert(report.includes('independent review NOT_COMPLETED'));
assert(report.includes('Day117 **NOT_STARTED**'));
const validator=read(`${REL}/product-defect-r8-validation-tests.result.json`);
assert.equal(validator.exit_code,0);
const gatePath='docs/management/gates/D116-PROGRESS-20261014-R8.json';
const sealPath=`${REL}/r8-document-publication-validation.json`;
assert(!fs.existsSync(path.join(ROOT,gatePath)));
assert(!fs.existsSync(path.join(ROOT,sealPath)));
const pins=[...docs.map(ref),ref(`${evidence}/acceptance-validation.json`),ref(`${evidence}/source-final.json`),ref(`${evidence}/provenance-validation.json`),ref(`${evidence}/cleanup-validation.json`),ref(`${REL}/product-defect-r8-validation-tests.result.json`),ref(import.meta.filename)];
pins.forEach(verifyArtifact);await new Promise(r=>setTimeout(r,250));pins.forEach(verifyArtifact);
assert.equal(fingerprint(inventory()),source.fingerprint);
const at=new Date().toISOString();
const gate={day:116,kind:'PROGRESS_NOT_EXIT',decision:'BLOCKED',at,source_fingerprint:source.fingerprint,counts:acceptance.counts,defects:acceptance.defects,acceptance:ref(`${evidence}/acceptance-validation.json`),provenance:ref(`${evidence}/provenance-validation.json`),cleanup:ref(`${evidence}/cleanup-validation.json`),report:ref(docs[0]),next_day_started:false,production_fix_authority:'NOT_APPROVED: test-only scope; narrow deviation required',review:{mode:'SELF_CHECK',independent_status:'NOT_COMPLETED',agent:'/root/day116_map_witness_review',context:'fork_turns=none, same model',failure:'Workspace credits exhausted before report; no review verdict',retry:false},limits:['80TESTED is state-owner execution count, not whole-App completion.','Current product witness has3failures; last passing980full tests precede new witness.','NativeGPS/TalkBack/systemIME/iOS/live tiles not tested.','No release approval.']};
fs.writeFileSync(path.join(ROOT,gatePath),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
const seal={decision:'PASS',scope:'Document/provenance publication only; Day116 remains BLOCKED',at,source_fingerprint:source.fingerprint,stable_files:[...pins,ref(gatePath)],validated_local_links:links,historical_evidence_unchanged:true,next_day_started:false};
seal.stable_files.forEach(verifyArtifact);
fs.writeFileSync(path.join(ROOT,sealPath),JSON.stringify(seal,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({document_publication:'PASS',day116:'BLOCKED',files:pins.length+1,links,gate:gatePath,seal:sealPath}));
