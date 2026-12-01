import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from '../day116/evidence.mjs';
export const OUT='output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1';
export const FAMILIES=['P1-05','P1-07','P1-08','P1-09','P1-10','P1-12','P1-14','P1-15','P1-16','P2-01','P2-04','P2-05','P2-08','P2-09','P2-10','P2-12','P2-13'];
if(process.argv[2]==='entry118'){
  const gate=read('docs/management/gates/D117-S0-STATES-20261019.json');assert.equal(gate.decision,'PASS');
  const seal=read('output-evidence/ui-v033-v034-runtime/day-117/run-20261019-r1/publication-seal.json');seal.stable_files.forEach(verifyArtifact);
  const files=inventory();assert.equal(fingerprint(files),gate.source_fingerprint);
  assert(!fs.existsSync(path.join(ROOT,OUT)),'Fresh root required');
  fs.mkdirSync(path.join(ROOT,OUT,'before'),{recursive:true});
  const docs=['docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'];
  const snapshots=[...files.filter(f=>f.path.startsWith('mobile/lib/')||f.path.startsWith('mobile/test/visual/')), ...docs.map(ref)].map(p=>{
    const dest=`${OUT}/before/${p.path}`;fs.mkdirSync(path.dirname(path.join(ROOT,dest)),{recursive:true});fs.copyFileSync(path.join(ROOT,p.path),path.join(ROOT,dest),fs.constants.COPYFILE_EXCL);return {original:p,snapshot:ref(dest)};
  });
  fs.writeFileSync(path.join(ROOT,OUT,'baseline.json'),JSON.stringify({day:118,at:new Date().toISOString(),dependency:ref('docs/management/gates/D117-S0-STATES-20261019.json'),historical_publication:seal.stable_files,source_fingerprint:fingerprint(files),files,snapshots,families:FAMILIES,viewports:[[360,800],[390,844],[430,932]],model_calls:0,external_calls:0},null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({entry:'PASS',files:files.length,snapshots:snapshots.length}));
}
