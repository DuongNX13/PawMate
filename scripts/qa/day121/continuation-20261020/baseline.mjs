import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../../day113/reconcile.mjs';
import {verifyArtifact} from '../../day115/validate.mjs';
import {fingerprint} from '../../day116/evidence.mjs';
export const OUT='output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2';
export const OLD='output-evidence/ui-v033-v034-runtime/day-121/run-20261019-r1';
export const write=(n,v)=>fs.writeFileSync(path.join(ROOT,OUT,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
if(process.argv[2]==='entry'){
 const seal=read(`${OLD}/publication-seal.json`);seal.stable_files.forEach(verifyArtifact);
 const gate=read('docs/management/gates/D121-EXIT-20261019.json');assert.equal(gate.decision,'BLOCKED');
 const files=inventory();assert.equal(fingerprint(files),gate.source_fingerprint);
 assert(!fs.existsSync(path.join(ROOT,OUT)));fs.mkdirSync(path.join(ROOT,OUT,'before'),{recursive:true});
 const docs=['docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md'];
 const snapshots=[...files.filter(r=>r.path.startsWith('mobile/lib/')||r.path.startsWith('mobile/test/')),...docs.map(ref)].map(r=>{
  const dest=`${OUT}/before/${r.path}`;fs.mkdirSync(path.dirname(path.join(ROOT,dest)),{recursive:true});fs.copyFileSync(path.join(ROOT,r.path),path.join(ROOT,dest),fs.constants.COPYFILE_EXCL);return{original:r,snapshot:ref(dest)};
 });
 write('baseline.json',{at:new Date().toISOString(),files,fingerprint:fingerprint(files),snapshots,previous_gate:ref('docs/management/gates/D121-EXIT-20261019.json'),previous_pins:seal.stable_files,authorization:'User20Oct: continue resolving Day121; measured B01 diagnosis and B02 typography/accessibility only; no IA/icon/order/route/color/default geometry change',stop:'One measured correction per failure class; no blind SafeArea repeat; no Day122'});
 console.log(JSON.stringify({entry:'PASS',source:files.length,pins:seal.stable_files.length,snapshots:snapshots.length}));
}
