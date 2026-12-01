// Read-only publication after owned writers stop; never extends a native deadline.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';import {fingerprint} from '../day116/evidence.mjs';
const id=process.argv[2];assert(['20261102-r22','20261110-r23','20261110-r24','20261110-r25'].includes(id));
const rel=`output-evidence/ui-v033-v034-runtime/day-122/closure-${id}`,root=path.join(ROOT,rel);
const pub=`output-evidence/ui-v033-v034-runtime/day-122/publication-${id}-terminal`,out=path.join(ROOT,pub);
assert(!fs.existsSync(out));
const check=p=>assert.deepEqual(ref(p.path),p);
const c=read(rel+'/contract.json'),co=read(rel+'/coordinator.json'),env=read(rel+'/envelope-result.json'),rt=read(rel+'/native/runtime-result.json');
assert(co.finished_at&&rt.finished_at);assert.equal(env.cleanup_failure,null);assert.deepEqual(rt.cleanup_errors,[]);
const restore=read(rel+'/restore.json'),before=read(rel+'/device-before.json'),cleanup=read(rel+'/cleanup.json');
assert.equal(restore.decision,'PASS');assert.deepEqual(restore.settings,before.settings);assert.equal(restore.display_matches,true);assert.equal(cleanup.decision,'PASS');
for(const k of ['settings_restored_readback','avd_config_unchanged','serial_absent','owner_pid_absent','ports_absent'])assert.equal(cleanup[k],true);
for(const p of [c.original_gate,c.avd_config,c.driver,c.collector,...c.inputs])check(p);
const apk=read(rel+'/apk.json');[apk.apk,...apk.inputs].forEach(check);
if(id==='20261110-r25'){const permission=read(rel+'/native/talkback-permission-restore.json');assert.equal(permission.decision,'PASS');assert.deepEqual(permission.before,permission.after);}
const b=read('output-evidence/ui-v033-v034-runtime/day-122/closure-20261020-r4/baseline.json');const source=inventory().filter(p=>b.source.some(q=>p.path===q.path));assert.equal(source.length,852);assert.equal(fingerprint(source),c.source_fingerprint);
const probe=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`$p=@(Get-CimInstance Win32_Process|Where-Object{$_.CommandLine -and $_.CommandLine.Contains('closure-${id}') -and $_.Name -in @('node.exe','cmd.exe','dart.exe','powershell.exe') -and $_.ProcessId -ne $PID}|Select-Object ProcessId,CreationDate,Name);$ports=@(Get-NetTCPConnection -LocalPort 5556,5557,8554 -State Listen -ErrorAction SilentlyContinue);@{writers=$p;ports=$ports.Count}|ConvertTo-Json -Depth 5 -Compress`],{encoding:'utf8',windowsHide:true,timeout:15000});assert.equal(probe.status,0);const live=JSON.parse(probe.stdout);assert.equal(live.writers.length,0,'Owned writers still running');assert.equal(live.ports,0);
const dev=spawnSync('C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe',['devices','-l'],{encoding:'utf8',windowsHide:true,timeout:10000});assert.equal(dev.status,0);assert(!/^emulator-5556\s/m.test(dev.stdout));
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const raw=walk(root).sort().map(ref);await new Promise(r=>setTimeout(r,300));raw.forEach(check);
const pattern=/(?:AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [^-]*PRIVATE KEY-----|Bearer [A-Za-z0-9._-]{30,})/;
for(const p of raw.filter(p=>/\.(json|jsonl|log|txt|xml|md)$/.test(p.path)))assert(!pattern.test(fs.readFileSync(path.join(ROOT,p.path),'utf8')),'Secret-pattern scan matched');
fs.mkdirSync(out);const write=(n,v)=>fs.writeFileSync(path.join(out,n+'.json'),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
write('cleanup-provenance-validation',{at:new Date().toISOString(),decision:'PASS_SCOPED_CLEANUP_PROVENANCE_ONLY',source852_unchanged:true,gate_unchanged:true,avd_unchanged:true,settings_readback:true,live,adb:dev.stdout,shared_adb_retained:true,historical_r8_cleanup:'INCONCLUSIVE_UNCHANGED'});
write('acceptance-validation',{at:new Date().toISOString(),decision:rt.failure?'FAILED_NATIVE_ATTEMPT':'REQUIRES_VISUAL_AND_ACTION_REVIEW',actions:rt.actions,failure:rt.failure,collector_finished:rt.collector_finished,coordinator_exit:co.exit_code,full_day122:false,responsive_delta:0,talkback_delta:0,system_delta:0,day122:'BLOCKED',day123:'NOT_STARTED'});
const own=fs.readdirSync(out).sort().map(n=>ref(`${pub}/${n}`));write('manifest',{at:new Date().toISOString(),artifacts:[...raw,...own],native_deadline_unchanged:c.deadline,publication_only:true,scope:'No acceptance promotion; original native evidence remains unmodified',source_refs:[ref('scripts/qa/day122-closure/publish-passive-terminal.mjs')],secret_scan:'BOUNDED_PATTERN_SCAN_ONLY_NO_UPLOAD',writers_stable:true});
const manifest=ref(pub+'/manifest.json');[...raw,...own].forEach(check);write('validation',{decision:'PASS_TERMINAL_PUBLICATION_ONLY',manifest,raw_artifacts:raw.length,full_day122:false});console.log(JSON.stringify({manifest,raw_artifacts:raw.length,native_failure:rt.failure,actions:rt.actions}));
