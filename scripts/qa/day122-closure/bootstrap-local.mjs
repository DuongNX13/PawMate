import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from '../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-bootstrap',out=path.join(ROOT,rel);
if(process.argv[2]==='prepare') {
 assert(!fs.existsSync(out),'Fresh local diagnostic required');
 const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
 const source=inventory().filter(p=>baseline.source.some(q=>q.path===p.path));
 assert.equal(source.length,852);assert.equal(fingerprint(source),baseline.source_fingerprint);
 const history=['closure-20261021-r9','closure-20261021-r10','diagnostic-20261021-frame-identity','diagnostic-20261021-command-monitor'].map(p=>ref(`output-evidence/ui-v033-v034-runtime/day-122/${p}/manifest.json`));
 fs.mkdirSync(path.join(out,'rollback'),{recursive:true});
 const inputs=['DeviceCanary.ps1','Invoke-R10Canary.ps1'].map(p=>`scripts/qa/day122-closure/${p}`);
 for(const p of inputs)fs.copyFileSync(path.join(ROOT,p),path.join(out,'rollback',path.basename(p)),fs.constants.COPYFILE_EXCL);
 fs.writeFileSync(path.join(out,'contract.json'),JSON.stringify({at:new Date().toISOString(),scope:'LOCAL_BOOTSTRAP_SAFETY_ONLY',
  source_fingerprint:fingerprint(source),protected_files:852,preimages:inputs.map(ref),history,
  original_gate:ref('docs/management/gates/D122-EXIT-20261020.json'),
  allowlist:['scripts/qa/day122-closure/DeviceCanary.ps1','scripts/qa/day122-closure/DeviceBootstrap.ps1','scripts/qa/day122-closure/Test-DeviceBootstrap.ps1','scripts/qa/day122-closure/bootstrap-local.mjs','scripts/qa/day122-closure/close-bootstrap-local.mjs','diagnostic evidence/report/board/ledger/checkpoint'],
  oracles:['Dependency or hash failure before spawn','Owner serialization/write failure cleans exact owned process','Original ErrorRecord retained','Sealed R10 rejected before dispatch'],
  real_boundary:'Owned PowerShell fixture process and Windows identity lookup',fake_boundary:'Emulator and Android not used',
  max_corrections_per_failure_class:1,android_boots:0,builds:0,model_calls:0,day122:'BLOCKED',day123:'NOT_STARTED'},null,2)+'\n',{flag:'wx'});
 console.log('LOCAL_BASELINE_READY');
} else {
 const mode=process.argv[2];assert(['red','red-corrected','red-owner','red-owner-corrected','green','green-corrected','final','final-c1'].includes(mode));
 assert(!fs.existsSync(path.join(out,'manifest.json')),'Sealed diagnostic');
 const prefix=path.join(out,mode);assert(!fs.existsSync(prefix+'.json'),'No repeated mode');
 const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','scripts/qa/day122-closure/Test-DeviceBootstrap.ps1','-Mode',mode,'-EvidenceRoot',out];
 const r=spawnSync('powershell.exe',args,{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:2e6});
 for(const c of ['stdout','stderr'])fs.writeFileSync(prefix+`.${c}.log`,r[c]??'',{flag:'wx'});
 fs.writeFileSync(prefix+'.json',JSON.stringify({at:new Date().toISOString(),command:['powershell.exe',...args],exit_code:r.status,error:r.error?.message??null,logs:['stdout','stderr'].map(c=>ref(prefix+`.${c}.log`))},null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({mode,exit_code:r.status,error:r.error?.message??null}));
 process.exitCode=r.status??1;
}
