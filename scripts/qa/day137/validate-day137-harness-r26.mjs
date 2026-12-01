import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { artifact, verifyReference } from './day137-provider-budget-r26.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
const rel='output-evidence/security/day137/d137-harness-readiness-20261006-r26',out=path.join(root,rel);
assert(!fs.existsSync(out),'FRESH_OUTPUT_REQUIRED');fs.mkdirSync(out);
const commands=[];
function run(id,exe,args,expectedExit=0,env={}){
  const startedAt=new Date().toISOString();
  const r=spawnSync(exe,args,{cwd:root,encoding:'utf8',timeout:60000,env:{...process.env,...env}});
  fs.writeFileSync(path.join(out,id+'.stdout.log'),r.stdout??'',{flag:'wx'});
  fs.writeFileSync(path.join(out,id+'.stderr.log'),r.stderr??'',{flag:'wx'});
  const row={id,exe,args,cwd:root,startedAt,endedAt:new Date().toISOString(),exit:r.status,expectedExit,signal:r.signal,error:r.error?.message??null};
  commands.push(row);fs.writeFileSync(path.join(out,id+'.command.json'),JSON.stringify(row,null,2)+'\n',{flag:'wx'});
  assert.equal(r.error,undefined,id);assert.equal(r.status,expectedExit,id);return r;
}
const producer='backend/scripts/day137-final-provider-proof-r26.ts',source=fs.readFileSync(path.join(root,producer),'utf8');
const defective='if (cleanupMode) cleanupBoundaryFailure ??= e;';assert(source.includes(defective));
const mutant=path.join(out,'controlled-no-latch-r26.ts.txt');
fs.writeFileSync(mutant,source.replace(defective,'/* Controlled mutation: restore SDK-masked fatal latch defect. */'),{flag:'wx'});
const red=run('red-latch',process.execPath,['--test','scripts/qa/day137/day137-provider-latch-r26.test.mjs'],1,{DAY137_LATCH_SOURCE:mutant});
assert((red.stdout+red.stderr).includes('Missing expected exception'),'RED_MUST_FAIL_LATCH_ORACLE');
const green=run('green',process.execPath,['--test',
 'scripts/qa/day137/day137-provider-readiness-r26.test.mjs',
 'scripts/qa/day137/day137-budget-terminal-regression-r26.test.mjs',
 'scripts/qa/day137/day137-provider-cleanup-r26.test.mjs',
 'scripts/qa/day137/day137-provider-latch-r26.test.mjs',
 'scripts/qa/day137/day137-provider-timestamp-integration-r24c.test.mjs',
 'scripts/qa/day137/day137-sql-timestamp-r24c.test.mjs']);
assert(/tests\s+99\b/.test(green.stdout));assert(/pass\s+99\b/.test(green.stdout));assert(/fail\s+0\b/.test(green.stdout));assert(/skipped\s+0\b/.test(green.stdout));
run('typecheck',process.execPath,['backend/node_modules/typescript/bin/tsc','--noEmit','--skipLibCheck','--target','ES2022','--module','commonjs','--moduleResolution','node','--esModuleInterop','true',producer]);
const shell='C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
run('parser',shell,['-NoProfile','-Command',"$t=$null;$e=$null;[void][System.Management.Automation.Language.Parser]::ParseFile('D:/My Playground/PawMate/scripts/qa/day137/Invoke-Day137FinalProvider-r26.ps1',[ref]$t,[ref]$e);if($e.Count){$e|Select-Object Message;exit 1};'PASS_POWERSHELL_PARSE'"]);
const controls='output-evidence/security/day137/d137-final-provider-controls-20261006-r26-prepared';
run('prepare',process.execPath,['scripts/qa/day137/prepare-day137-provider-contract-r26.mjs','d137-final-provider-ready-20261006-r26',controls]);
const pending=run('pending-preflight',shell,['-NoProfile','-File',path.join(root,'scripts/qa/day137/Invoke-Day137FinalProvider-r26.ps1'),'-RunId','d137-final-provider-ready-20261006-r26','-EnvelopePath',path.join(root,controls,'contract.json'),'-PreflightOnly'],1);
assert((pending.stdout+pending.stderr).includes('FRESH_AUTHORITY_REQUIRED'));
assert(!fs.existsSync(path.join(root,controls,'request-budget.json')));
assert(!fs.existsSync(path.join(root,'output-evidence/security/day137/d137-final-provider-ready-20261006-r26')));
const basis=JSON.parse(fs.readFileSync(path.join(root,'output-evidence/security/day137/d137-completion-20261005-r13/source-manifest.json'),'utf8'));
basis.files.forEach(ref=>verifyReference(root,ref));assert.equal(basis.files.length,1107);
const topology=JSON.parse(fs.readFileSync(path.join(root,'output-evidence/security/day137/d137-harness-correction-20261006-r26/direct-verification.topology.json'),'utf8'));
assert.equal(topology.launcher.pid,topology.fixture.pid);assert.equal(topology.survivedWrapperStop,false);
const rootCause=JSON.parse(fs.readFileSync(path.join(root,'output-evidence/security/day137/d137-cleanup-traversal-20261006-r26/summary.json'),'utf8'));
assert.equal(rootCause.preFixExitCode,1);assert.equal(rootCause.correctedExitCode,0);assert.equal(rootCause.actualProviderCalls,0);
fs.writeFileSync(path.join(out,'validation.json'),JSON.stringify({verdict:'PASS_LOCAL_HARNESS_FIX_AND_INERT_PID_PROOF_NOT_PROVIDER_ACCEPTANCE',
 tests:{passed:99,failed:0,skipped:0},commands,cleanupRedGreen:artifact(root,'output-evidence/security/day137/d137-cleanup-traversal-20261006-r26/summary.json'),
 latchCounterfactual:{exit:1,intendedFailure:true},pidProof:artifact(root,'output-evidence/security/day137/d137-harness-correction-20261006-r26/direct-verification.topology.json'),
 legacyChildSurvival:'NOT_REPRODUCED_NO_ORPHAN_DEFECT_CLAIM',sourceFilesUnchanged:1107,
 pendingPreflightBlocked:true,budgetNotStarted:true,providerRetested:false,cloudCalls:0,localApiCalls:0,servicesStarted:0,
 sourceFingerprint:basis.sourceFingerprint,fullDay137Acceptance:false},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({tests:99,redExit:1,greenExit:0,noEmitExit:0,cloudCalls:0,fullDay137Acceptance:false}));
