import fs from 'node:fs';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {abs,save} from './init.mjs';
const py='C:/Users/duongnx/AppData/Local/Programs/Python/Python312/python.exe';
const cli='C:/Users/duongnx/.codex/skills/testing-qe/scripts/qe-run.py';
function call(args){const raw=execFileSync(py,['-B','-X','utf8',cli,...args],{encoding:'utf8',maxBuffer:8e6});const result=JSON.parse(raw);if(!result.ok)throw Error(result.error);return result.result;}
if(process.argv[2]==='prepare-canary122'){
 const evidence=call(['capture','--root',abs('campaign'),'--source',abs('device-before.json'),'--event-id','device-identity']);
 const events=[{kind:'IDENTITY',payload:{context_id:'native',browser:'Android native emulator',target:'emulator-5556 API35',actor:'agent-local-fixture',tenant:'isolated-read-only-AVD',detail:'Owned serial/API verified by ADB; fresh read-only overlay, snapshot retained',evidence:[evidence]}},...['P1-07','P1-08','P2-09'].map(f=>({kind:'TRIAGE',payload:{case_id:`ANDROID-${f}-390x844`,state:'READY',owner:'AGENT',detail:'Native boot, display and exact UID fixture ready; host checkpoint strategy canary only',resume:'Inspect actual host screenshot before broader execution',next_action:'inspect',evidence:[evidence]}}))];
 save('canary-readiness.json',events);call(['observe','--root',abs('campaign'),'--input',abs('canary-readiness.json')]);
 for(const f of ['P1-07','P1-08','P2-09']){const p={id:`host-canary-${f}`,case_id:`ANDROID-${f}-390x844`,action_id:'inspect'};save(`admit-${f}.json`,p);call(['prepare','--root',abs('campaign'),'--input',abs(`admit-${f}.json`)]);}
 console.log('Three canary cases dispatched before device execution; other117 remain unexecuted');
}
if(process.argv[2]==='result-canary122'){
 const result=JSON.parse(fs.readFileSync(abs('host-canary-1-result.json'),'utf8'));
 const proof=call(['capture','--root',abs('campaign'),'--source',abs('host-canary-1-result.json'),'--event-id','host-canary-first-result']);
 const rows=['P1-07','P1-08','P2-09'].map(f=>({kind:'RESULT',payload:{id:`host-canary-${f}`,result:result.exit_code===0?'SUCCESS':'FAILED',effect:'NONE',detail:`Host capture canary batch exit ${result.exit_code}; checkpoint count ${result.checkpoints}; visual assertions remain separately reviewed`,evidence:[proof]}}));
 save('canary-results.json',rows);call(['observe','--root',abs('campaign'),'--input',abs('canary-results.json')]);
 console.log('Retained batch execution result, no fabricated visual PASS');
}
if(process.argv[2]==='prepare-batch122'){
 const name=process.argv[3],families=process.argv[4].split(','),size=process.argv[5];
 if(!/^host-[a-z0-9-]+$/.test(name)||!/^\d+x\d+$/.test(size))throw Error('Explicit batch identity');
 const stress=process.argv[6]==='stress';
 const caseId=f=>stress?`ANDROID-STRESS-${f}`:`ANDROID-${f}-${size}`;
 const evidence=call(['capture','--root',abs('campaign'),'--source',abs(`${name}-fixture.json`),'--event-id',`${name}-fixture`]);
 save(`${name}-readiness.json`,families.map(f=>({kind:'TRIAGE',payload:{case_id:caseId(f),state:'READY',owner:'AGENT',detail:'Host screenshot handshake canary proven; fresh UID fixture roundtrip retained',resume:'Review each retained checkpoint independently',next_action:'inspect',evidence:[evidence]}})));
 call(['observe','--root',abs('campaign'),'--input',abs(`${name}-readiness.json`)]);
 for(const f of families){const p={id:`${name}-${f}`,case_id:caseId(f),action_id:'inspect'};save(`admit-${name}-${f}.json`,p);call(['prepare','--root',abs('campaign'),'--input',abs(`admit-${name}-${f}.json`)]);}
 console.log(JSON.stringify({batch:name,prepared:families.length}));
}
if(process.argv[2]==='result-batch122'){
 const name=process.argv[3],families=process.argv[4].split(',');
 const result=JSON.parse(fs.readFileSync(abs(`${name}-result.json`),'utf8'));
 const proof=call(['capture','--root',abs('campaign'),'--source',abs(`${name}-result.json`),'--event-id',`${name}-runtime-result`]);
 save(`${name}-results.json`,families.map(f=>({kind:'RESULT',payload:{id:`${name}-${f}`,result:result.exit_code===0?'SUCCESS':'FAILED',effect:'NONE',detail:`Host checkpoint batch exit ${result.exit_code}; per-row runtime and visual review are separate`,evidence:[proof]}})));
 call(['observe','--root',abs('campaign'),'--input',abs(`${name}-results.json`)]);
 console.log(JSON.stringify({batch:name,results:families.length,visual_pass_claim:false}));
}
