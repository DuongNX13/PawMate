// Local publication/quality checks only. Never dispatches ADB, Flutter or emulator.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import{spawnSync}from'node:child_process';
import{ROOT,ref,read,inventory}from'../day113/reconcile.mjs';import{fingerprint}from'../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/r15-publication-20261022',out=path.join(ROOT,rel);
assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p);
const run='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r15',local='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-command-observation';
const contract=read(`${run}/contract.json`);assert(Date.now()<Date.parse(contract.deadline));
const manifests=[ref(`${run}/manifest.json`),ref(`${local}/manifest.json`)];
for(const m of manifests){check(m);read(m.path).artifacts.forEach(check);}
read(`${local}/manifest.json`).source_refs.forEach(check);
const rollback=read(`${local}/contract.json`).rollback;
assert.equal(rollback.sha256,read(`${run}/preflight.json`).inputs.find(p=>p.path.endsWith('/native-journey.mjs')).sha256);
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const files=inventory().filter(p=>baseline.source.some(q=>p.path===q.path));assert.equal(files.length,852);assert.equal(fingerprint(files),contract.source_fingerprint);
check(contract.original_gate);check(contract.avd_config);contract.historical.forEach(m=>{check(m);read(m.path).artifacts.forEach(check);});
const dependencyInputs=['backend/package.json','backend/package-lock.json'].map(ref);
const started=new Date().toISOString();
const audit=spawnSync('cmd.exe',['/d','/s','/c','npm.cmd audit --json --ignore-scripts'],{cwd:path.join(ROOT,'backend'),encoding:'utf8',timeout:30000,windowsHide:true,maxBuffer:8e6});
for(const k of ['stdout','stderr'])fs.writeFileSync(path.join(out,`audit.${k}.log`),audit[k]??'',{flag:'wx'});
let vulnerabilities=null,parseError=null;try{vulnerabilities=JSON.parse(audit.stdout).metadata?.vulnerabilities??null;}catch(e){parseError=e.message;}
dependencyInputs.forEach(check);
write('dependency-audit',{started_at:started,finished_at:new Date().toISOString(),command:['npm.cmd','audit','--json','--ignore-scripts'],exit_code:audit.status,error:audit.error?.message??null,parse_error:parseError,vulnerabilities,inputs:dependencyInputs,no_install_or_dependency_change:true});
const syntax=spawnSync(process.execPath,['--check','scripts/qa/day122-closure/native-journey.mjs'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(syntax.status,0);
const diff=spawnSync('git',['diff','--check','--','scripts/qa/day122-closure','docs/goals/day122-android-closure/state.yaml','docs/qa/day122/DAY122_CLOSURE_R15_ANDROID_20261022.md'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(diff.status,0);
const board=fs.readFileSync(path.join(ROOT,'docs/goals/day122-android-closure/state.yaml'),'utf8');assert(board.includes('active_task: T003'));assert(board.includes('Health0of6'));assert(board.includes('Day123NOT_STARTED'));
let yamlParse='UNAVAILABLE_NO_INSTALL';try{const{createRequire}=await import('node:module');const require=createRequire(path.join(ROOT,'backend/package.json'));const yaml=require('yaml');const parsed=yaml.parse(board);assert.equal(parsed.active_task,'T003');yamlParse='PASS';}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
const docs=['docs/qa/day122/DAY122_CLOSURE_R15_ANDROID_20261022.md','docs/goals/day122-android-closure/state.yaml','docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'].map(ref);
const artifacts=fs.readdirSync(out).sort().map(n=>ref(`${rel}/${n}`));await new Promise(r=>setTimeout(r,250));artifacts.forEach(check);
write('validation',{at:new Date().toISOString(),decision:'PASS_R15_SCOPED_PUBLICATION_PROVENANCE_ONLY',manifests,artifacts,docs,source852_unchanged:true,rollback_matches_r15_executed_host:true,historical_unchanged:true,node_syntax_exit:syntax.status,targeted_diffcheck_exit:diff.status,yaml_parse:yamlParse,dependency_audit_exit:audit.status,vulnerabilities,fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED',limits:['No native retry','No independent visual review','No full Flutter/backend regression or CI/complexity','YAML structure only claimed if parser available']});
console.log(JSON.stringify({validation:ref(`${rel}/validation.json`),vulnerabilities,yamlParse}));
