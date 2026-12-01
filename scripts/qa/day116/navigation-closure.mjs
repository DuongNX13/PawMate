import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT,inventory,ref,read} from '../day113/reconcile.mjs';
import {fingerprint} from './evidence.mjs';
import {verifyArtifact} from '../day115/validate.mjs';
export const NAV='mobile/lib/core/widgets/pawmate_bottom_nav.dart';
export const OUT='output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r10';
export const output=path.join(ROOT,OUT);
const write=(name,value)=>fs.writeFileSync(path.join(output,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
if(process.argv[2]==='init') {
  const seal=read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9/r9-publication-seal.json');
  seal.stable_files.forEach(verifyArtifact);
  assert.equal(fingerprint(inventory()),seal.source_fingerprint);
  assert(!fs.existsSync(output));fs.mkdirSync(output);
  const files=inventory();
  const targets=[NAV,'mobile/test/features/rescue/day116_navigation_geometry_test.dart','mobile/test/core/widgets/pawmate_bottom_nav_accessibility_test.dart',
    'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'];
  const backups=targets.map(file=>{const to=path.join(output,'before',file);fs.mkdirSync(path.dirname(to),{recursive:true});
    fs.copyFileSync(path.join(ROOT,file),to,fs.constants.COPYFILE_EXCL);return {original:ref(file),copy:ref(`${OUT}/before/${file}`)};});
  write('baseline.json',{day:116,run:'closure-20261014-r10',at:new Date().toISOString(),files,source_fingerprint:fingerprint(files),backups,
    predecessor:ref('docs/management/gates/D116-PROGRESS-20261014-R9.json'),predecessor_seal:ref('output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9/r9-publication-seal.json'),
    authority:{request:'tiếp tục đi',reply_to:'request for narrow navigation adaptive-label deviation',production_allowlist:[NAV],preserve:['tabs','icons','colors','routes','physical bottom safe-area'],max_correction_per_failure_class:1,cloud_model_image_calls:0},
    protected:files.filter(f=>!f.path.startsWith('mobile/test/')&&f.path!==NAV),next_day_started:false});
  write('matrix-initial.json',read('output-evidence/ui-v033-v034-runtime/day-116/closure-20261014-r9/progress-w3/state-application-matrix.json'));
  console.log(JSON.stringify({baseline:'PASS',files:files.length,rollback_files:backups.length,production_allowlist:[NAV],out:OUT}));
}
if(process.argv[2]==='freeze') {
  const baseline=read(`${OUT}/baseline.json`),files=inventory();
  baseline.protected.forEach(verifyArtifact);
  verifyArtifact(baseline.predecessor);verifyArtifact(baseline.predecessor_seal);
  const old=new Map(baseline.files.map(f=>[f.path,f]));
  const delta=files.filter(f=>old.get(f.path)?.sha256!==f.sha256);
  assert(delta.every(f=>f.path===NAV||f.path.startsWith('mobile/test/')));
  assert(baseline.files.every(f=>files.some(n=>n.path===f.path)));
  assert.equal(delta.filter(f=>!f.path.startsWith('mobile/test/')).length,1);
  const source_fingerprint=fingerprint(files);
  const name=process.argv[3]??'candidate.json';
  assert(/^candidate(?:-[a-z0-9-]+)?\.json$/.test(name));
  write(name,{day:116,run:'closure-20261014-r10',at:new Date().toISOString(),
    source_fingerprint,files,delta,protected_verified:baseline.protected.length,
    production_allowlist:[NAV],next_day_started:false,
    harness:ref('scripts/qa/day116/navigation-closure.mjs')});
  console.log(JSON.stringify({candidate:source_fingerprint,files:files.length,deltas:delta.map(f=>f.path)}));
}
