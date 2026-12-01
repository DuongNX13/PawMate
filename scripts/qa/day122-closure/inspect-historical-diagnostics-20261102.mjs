import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {ROOT,read,ref} from '../day113/reconcile.mjs';
import {parseDeviceLog,inspectCapturedInterval} from './diagnostic-interval.mjs';
const base='output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4';
const host='output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2';
const rel='output-evidence/ui-v033-v034-runtime/day-122/diagnostics-inspection-20261102',out=path.join(ROOT,rel);
assert(!fs.existsSync(out));
const logPath=`${host}/final-logcat.stdout.log`,log=fs.readFileSync(path.join(ROOT,logPath),'utf8');
const timezoneLine=log.split(/\r?\n/).findIndex(x=>x.includes("successfully set property 'vendor.qemu.timezone' to 'Asia/Bangkok'"))+1;
assert(timezoneLine>0);const parsed=parseDeviceLog(log,{year:2026,utcOffsetMinutes:420});
const check=p=>assert.deepEqual(ref(p.path),p);
const sourcePins=[ref(logPath),ref(`${base}/coverage-map.json`)],results=[];
const contract=read(`${base}/contract.json`),coverage=read(`${base}/coverage-map.json`);
for(const id of contract.required_responsive_ids){
 const row=coverage.rows.find(x=>x.id===id);assert(row);
 if(id==='ANDROID-STRESS-Onboarding'){results.push({id,decision:'NOT_INSPECTED_SEPARATE_BOOT_REQUIRES_CLOCK_PROOF',limits:'Separate r3 log not covered by r2 timezone evidence'});continue;}
 row.evidence.forEach(check);
 const pngs=row.evidence.filter(x=>x.path.endsWith('.png'));assert.equal(pngs.length,2);
 const packets=pngs.map(p=>{const jp=p.path.replace(/\.png$/,'.json');sourcePins.push(ref(jp));const packet=read(jp);assert.equal(packet.png_sha256,p.sha256);return packet;});
 const runtimePath=row.evidence.find(x=>x.path.endsWith('-result.json'));assert(runtimePath);const runtime=read(runtimePath.path);
 if(!runtime.ended_at)throw Error('Expected host batch runtime bounds');
 const result=inspectCapturedInterval({rows:parsed,id,packets,packageName:'com.pawmate.pawmate_mobile',runtime,timezoneProven:true});
 result.runtime=runtimePath;result.pngs=pngs;sourcePins.push(...pngs,runtimePath);results.push(result);
}
const tests=spawnSync(process.execPath,['--test','--experimental-test-coverage','scripts/qa/day122-closure/diagnostic-interval.test.mjs'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:30000});
assert.equal(tests.status,0,tests.stdout+tests.stderr);
fs.mkdirSync(out);const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
write('inspection',{at:new Date().toISOString(),source_log:ref(logPath),timezone:{value:'Asia/Bangkok',utc_offset_minutes:420,evidence_line:timezoneLine},results,counts:results.reduce((a,x)=>(a[x.decision]=(a[x.decision]??0)+1,a),{}),no_new_native_acceptance:true,day122:'BLOCKED',day123:'NOT_STARTED'});
for(const stream of ['stdout','stderr'])fs.writeFileSync(path.join(out,`tests.${stream}.log`),tests[stream]??'',{flag:'wx'});
const unique=[...new Map(sourcePins.map(p=>[p.path,p])).values()];unique.forEach(check);
write('validation',{at:new Date().toISOString(),decision:'PASS_HISTORICAL_INSPECTION_ONLY',tests_exit_code:tests.status,required_rows:113,inspected:results.filter(x=>x.pid).length,unresolved:results.filter(x=>x.decision==='UNRESOLVED_DIAGNOSTICS').length,uninspected:results.filter(x=>!x.pid).length,source_pins:unique.length,no_gate_mutation:true});
const artifacts=fs.readdirSync(out).map(n=>ref(`${rel}/${n}`));await new Promise(r=>setTimeout(r,250));artifacts.forEach(check);unique.forEach(check);
write('manifest',{at:new Date().toISOString(),artifacts,inputs:unique,sources:['diagnostic-interval.mjs','diagnostic-interval.test.mjs','inspect-historical-diagnostics-20261102.mjs'].map(n=>ref(`scripts/qa/day122-closure/${n}`))});
console.log(JSON.stringify({manifest:ref(`${rel}/manifest.json`),counts:read(`${rel}/inspection.json`).counts}));
