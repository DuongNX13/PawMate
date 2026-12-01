// Publication only; no emulator, Flutter build, dependency installation or writes to sealed evidence.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import{spawnSync}from'node:child_process';
import{ROOT,ref,read,inventory}from'../day113/reconcile.mjs';import{fingerprint}from'../day116/evidence.mjs';
const rel='output-evidence/ui-v033-v034-runtime/day-122/r16-publication-20261022',out=path.join(ROOT,rel);
assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const check=p=>assert.deepEqual(ref(p.path),p);
const run='output-evidence/ui-v033-v034-runtime/day-122/closure-20261022-r16',local='output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-requested-ime';
const contract=read(run+'/contract.json');assert(Date.now()<Date.parse(contract.deadline));
const manifests=[ref(run+'/manifest.json'),ref(local+'/manifest.json')];
for(const p of manifests){check(p);read(p.path).artifacts.forEach(check);}
for(const p of read(run+'/preflight.json').inputs)check(p);
read(local+'/manifest.json').source_refs.forEach(check);
const observer=read('output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-command-observation/manifest.json');
assert.equal(ref(run+'/rollback/native-journey.mjs').sha256,observer.source_refs.find(p=>p.path.endsWith('/native-journey.mjs')).sha256);
const baseline=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');
const source=inventory().filter(p=>baseline.source.some(q=>p.path===q.path));assert.equal(source.length,852);assert.equal(fingerprint(source),contract.source_fingerprint);
check(contract.original_gate);check(contract.avd_config);contract.historical.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});
const auditRef=ref('output-evidence/ui-v033-v034-runtime/day-122/r15-publication-20261022/dependency-audit.json');
const audit=read(auditRef.path);audit.inputs.forEach(check);
write('dependency-audit-reuse',{at:new Date().toISOString(),source:auditRef,inputs_unchanged:true,fresh_audit:false,exit_code:audit.exit_code,vulnerabilities:audit.vulnerabilities,reason:'No dependency/build inputs changed; readonly audit already captured today; no reinstall or upgrade.'});
const files=['launch-r16.mjs','close-r16.mjs','native-journey.mjs','requested-ime-local.mjs','publish-r16.mjs'];
const syntax=files.map(n=>{const r=spawnSync(process.execPath,['--check','scripts/qa/day122-closure/'+n],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(r.status,0);return {file:n,exit_code:r.status};});
const diff=spawnSync('git',['diff','--check','--','scripts/qa/day122-closure','docs/goals/day122-android-closure/state.yaml','docs/qa/day122/DAY122_CLOSURE_R16_ANDROID_20261022.md'],{cwd:ROOT,encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(diff.status,0);
const board=fs.readFileSync(path.join(ROOT,'docs/goals/day122-android-closure/state.yaml'),'utf8');
assert(board.includes('active_task: T003')&&board.includes('R16sealed Health2of6')&&board.includes('Day123NOT_STARTED'));
let yamlParse='UNAVAILABLE_NO_INSTALL';try{const{createRequire}=await import('node:module');const require=createRequire(path.join(ROOT,'backend/package.json'));const yaml=require('yaml');assert.equal(yaml.parse(board).active_task,'T003');yamlParse='PASS';}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
const docs=['docs/qa/day122/DAY122_CLOSURE_R16_ANDROID_20261022.md','docs/goals/day122-android-closure/state.yaml','docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md'].map(ref);
const validation={at:new Date().toISOString(),decision:'PASS_R16_SCOPED_PUBLICATION_PROVENANCE_ONLY',manifests,docs,source852_unchanged:true,rollback_matches_pre_R16_observed_host:true,historical_unchanged:true,node_syntax:syntax,targeted_diffcheck_exit:diff.status,yaml_parse:yamlParse,dependency_audit_reused:true,dependency_audit_exit:audit.exit_code,vulnerabilities:audit.vulnerabilities,fullDay122Acceptance:false,day122:'BLOCKED',day123:'NOT_STARTED',candidate_integrated:false,native_retest:'NOT_RUN',limits:['No full Flutter/backend regression, build or CI/complexity','No independent visual review','YAML parse claimed only if parser exists','Local candidate is not packaged in APK']};
await new Promise(r=>setTimeout(r,250));manifests.forEach(p=>{check(p);read(p.path).artifacts.forEach(check);});docs.forEach(check);
write('validation',validation);console.log(JSON.stringify({validation:ref(rel+'/validation.json'),yamlParse}));
