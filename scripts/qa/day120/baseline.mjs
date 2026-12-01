import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
import {fingerprint} from '../day116/evidence.mjs';
export const OUT='output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1';
export const FAMILIES=['P1-01','P1-02','P1-03','P1-04','P1-06','P1-11','P1-13','P2-02','P2-03','P2-06','P2-07','P2-11','P2-14','P2-15','P2-16','DT-02','DT-06','DT-07','DT-08','DT-09','DT-10'];
export const DOCS=['docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'];
export const write=(n,v)=>fs.writeFileSync(path.join(ROOT,OUT,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
if(process.argv[2]==='entry120'){
 const gate=read('docs/management/gates/D119-EXIT-20261019.json');assert.equal(gate.decision,'PASS');
 const seal=read('output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1/publication-seal.json');seal.stable_files.forEach(verifyArtifact);
 const files=inventory();assert.equal(fingerprint(files),gate.source_fingerprint);
 assert(!fs.existsSync(path.join(ROOT,OUT)),'Fresh run required');fs.mkdirSync(path.join(ROOT,OUT,'before'),{recursive:true});
 const snapshots=[...files.filter(f=>f.path.startsWith('mobile/lib/')||f.path.startsWith('mobile/test/')),...DOCS.map(ref)].map(p=>{
  const dest=`${OUT}/before/${p.path}`;fs.mkdirSync(path.dirname(path.join(ROOT,dest)),{recursive:true});fs.copyFileSync(path.join(ROOT,p.path),path.join(ROOT,dest),fs.constants.COPYFILE_EXCL);return{original:p,snapshot:ref(dest)};
 });
 write('baseline.json',{day:120,at:new Date().toISOString(),dependency:ref('docs/management/gates/D119-EXIT-20261019.json'),historical_publication:seal.stable_files,files,source_fingerprint:fingerprint(files),snapshots,families:FAMILIES,viewports:[[360,800],[430,932]],external_calls:0,model_calls:0});
 console.log(JSON.stringify({entry:'PASS',source:files.length,pins:seal.stable_files.length,snapshots:snapshots.length}));
}
