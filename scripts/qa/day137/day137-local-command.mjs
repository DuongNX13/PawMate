import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const POWERSHELL='C:/Users/duongnx/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/powershell/pwsh.exe';
const psLiteral=value=>"'"+String(value).replaceAll("'","''")+"'";
const powershellJson=code=>JSON.parse(execFileSync(POWERSHELL,['-NoProfile','-EncodedCommand',
  Buffer.from("$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue';"+code,'utf16le').toString('base64')],
  {encoding:'utf8',timeout:15000,stdio:['ignore','pipe','pipe']}));
export function captureCommandIdentity(pid,executable){
  assert(Number.isInteger(pid)&&pid>0);
  const value=powershellJson(`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}'; if(-not $p){'null';return}; $d=[Diagnostics.Process]::GetProcessById(${pid}); [pscustomobject]@{pid=${pid};startTime=$d.StartTime.ToUniversalTime().ToString('o');cimStart=$p.CreationDate.ToUniversalTime().ToString('o');executable=$p.ExecutablePath;commandLine=$p.CommandLine}|ConvertTo-Json -Compress`);
  if(value)assert.equal(path.resolve(value.executable).toLowerCase(),path.resolve(executable).toLowerCase(),'COMMAND_EXECUTABLE_IDENTITY');
  return value;
}
export function stopOwnedCommand(root,identity){
  assert(identity,'NO_OWNED_IDENTITY_NO_KILL');
  const encoded=Buffer.from(JSON.stringify(identity),'utf8').toString('base64');
  const library=path.join(root,'scripts/qa/day137/Invoke-Day137QualityDatabase.ps1');
  return powershellJson(`$saved=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encoded}'))|ConvertFrom-Json -DateKind String; $p=Get-CimInstance Win32_Process -Filter "ProcessId=$($saved.pid)"; if(-not $p){[pscustomobject]@{verdict='ROOT_ALREADY_GONE_DESCENDANTS_UNVERIFIED';identities=@();allGone=$false}|ConvertTo-Json -Compress;return}; if($p.CreationDate.ToUniversalTime().ToString('o') -ne $saved.cimStart -or $p.ExecutablePath -ne $saved.executable -or $p.CommandLine -ne $saved.commandLine){throw 'Owned command identity changed; do not kill'}; . ${psLiteral(library)} -RunId owned-command-containment -LibraryOnly; $d=[Diagnostics.Process]::GetProcessById($saved.pid); $identities[[int]$saved.pid]=@{startTime=$saved.startTime}; $tree=StopOwnedTree $d $saved.executable $saved.commandLine; [pscustomobject]@{verdict='PASS_OWNED_COMMAND_TREE_STOPPED';identities=@($tree);allGone=$true}|ConvertTo-Json -Depth 8 -Compress`);
}

// Local command evidence only: exit0 is never a Day137 acceptance verdict.
export function validateCoverageScope(sourcePaths, summary) {
  const normalize=p=>p.replaceAll('\\','/').toLowerCase();
  const expected=sourcePaths.filter(p=>p.endsWith('.ts')&&!p.endsWith('.d.ts')).map(normalize);
  const actual=Object.keys(summary).filter(p=>p!=='total').map(normalize);
  assert.equal(new Set(expected).size,expected.length,'DUPLICATE_SOURCE_PATH');
  assert.deepEqual([...actual].sort(),[...expected].sort(),'COVERAGE_SCOPE_GAP');
  for(const metric of ['lines','statements','functions','branches'])assert(summary.total[metric].pct>=80,'COVERAGE_THRESHOLD:'+metric);
  return {verdict:'PASS_ALL_EXECUTABLE_SOURCE_AND_ALL_FOUR_80',sourceFiles:expected.length,metrics:summary.total};
}
export function snapshotQualityReview(root, out) {
  const dir=path.resolve(root,out),boundary=path.resolve(root,'output-evidence/security/day137')+path.sep;
  assert(dir.startsWith(boundary)&&!fs.existsSync(dir),'FRESH_SCOPED_REVIEW_REQUIRED');
  const files=[];
  const walk=rel=>{for(const e of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
    assert(!e.isSymbolicLink(),'NO_SYMLINK_SNAPSHOT');
    const p=rel+'/'+e.name;if(e.isDirectory())walk(p);else if(e.name.endsWith('.ts'))files.push(p);
  }};
  walk('backend/src');walk('backend/tests');
  files.push('backend/jest.config.cjs','backend/.eslintrc.cjs','backend/tsconfig.json','backend/package.json',
    'backend/package-lock.json','backend/prisma/schema.prisma','docs/qa/security/day137/DAY137_CLOSURE_PLAN_20261007.md');
  const baselineRel='output-evidence/security/day137/d137-full-closure-20261007/baseline.json';
  const baseline=JSON.parse(fs.readFileSync(path.join(root,baselineRel),'utf8'));
  for(const p of baseline.productionAllowlist){
    const match=baseline.files.find(f=>f.path===p);assert(match,'MISSING_BEFORE:'+p);
    const b=fs.readFileSync(path.join(root,match.backup));assert.equal(createHash('sha256').update(b).digest('hex'),match.sha256);
    files.push(match.backup);
  }
  const refs=files.sort().map(p=>{
    const b=fs.readFileSync(path.join(root,p)),sha256=createHash('sha256').update(b).digest('hex');
    const destination=path.join(dir,'files',p);fs.mkdirSync(path.dirname(destination),{recursive:true});
    fs.writeFileSync(destination,b,{flag:'wx'});
    assert.equal(createHash('sha256').update(fs.readFileSync(destination)).digest('hex'),sha256);
    return{path:p,bytes:b.length,sha256,snapshot:path.relative(root,destination).replaceAll('\\','/')};
  });
  const manifest={kind:'frozen-quality-review-only',capturedAt:new Date().toISOString(),head:baseline.head,
    files:refs,fingerprint:createHash('sha256').update(JSON.stringify(refs)).digest('hex'),fullDay137Acceptance:false};
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
  return manifest;
}
export function freezeSourceCandidate(root, out) {
  const files=[];
  const walk=rel=>{for(const e of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
    assert(!e.isSymbolicLink(),'NO_SOURCE_SYMLINK');const p=rel+'/'+e.name;
    if(e.isDirectory())walk(p);else if(/\.(ts|mts|mjs|cjs|json|ps1|sql)$/.test(e.name))files.push(p);
  }};
  for(const d of ['backend/src','backend/tests','backend/scripts','backend/prisma/sql','scripts/qa/day137'])walk(d);
  files.push('backend/prisma/schema.prisma','backend/package.json','backend/package-lock.json','backend/.eslintrc.cjs',
    'backend/jest.config.cjs','backend/tsconfig.json','backend/tsconfig.test.json',
    'scripts/qa/day134/day134-local-schema-parity.sql','output-evidence/security/day137/d137-local-private-20261005-r20/fixture.png');
  const refs=[...new Set(files)].sort().map(p=>{const b=fs.readFileSync(path.join(root,p));return {path:p,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};});
  const result={schemaVersion:1,sourceFingerprint:createHash('sha256').update(JSON.stringify(refs)).digest('hex'),files:refs,
    capturedAt:new Date().toISOString(),nodeVersion:process.version,scope:'W3 source candidate; not final whole-Day freeze/signoff',fullDay137Acceptance:false};
  const target=path.resolve(root,out);assert(target.startsWith(path.resolve(root,'output-evidence/security/day137')+path.sep));
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  return result;
}
export async function runCommand({ root, out, id, executable, args, cwd, timeoutMs = 120000, env = process.env }) {
  assert(/^[a-z0-9-]+$/.test(id));
  const dir = path.resolve(root, out);
  assert(dir.startsWith(path.resolve(root, 'output-evidence/security/day137') + path.sep));
  fs.mkdirSync(dir, { recursive: true });
  const stdoutPath = path.join(dir, id + '.stdout.log'), stderrPath = path.join(dir, id + '.stderr.log');
  const stdout = fs.openSync(stdoutPath, 'wx'), stderr = fs.openSync(stderrPath, 'wx');
  const startedAt = new Date().toISOString();
  const child = spawn(executable, args, { cwd, env, windowsHide: true, stdio: ['ignore', stdout, stderr] });
  let identity,identityError,containment,containmentError;
  if(process.platform==='win32'&&child.pid){
    try{identity=captureCommandIdentity(child.pid,executable);}catch(e){identityError=String(e);}
  }
  let timedOut = false;
  let finishBlockedTimeout;
  const timer = setTimeout(() => {
    timedOut = true;
    try{
      if(process.platform==='win32'){
        containment=stopOwnedCommand(root,identity);
        assert.equal(containment.allGone,true,'TIMEOUT_DESCENDANTS_UNVERIFIED');
      }else child.kill();
    }catch(e){containmentError=String(e);child.unref();finishBlockedTimeout?.([undefined,'OWNERSHIP_CLEANUP_BLOCKED']);}
  }, Math.max(1,timeoutMs-(Date.now()-Date.parse(startedAt))));
  let exitCode, signal, error;
  try {
    [exitCode, signal] = await new Promise((resolve, reject) => {
      finishBlockedTimeout=resolve;
      child.once('error', reject); child.once('close', (...values) => resolve(values));
    });
  } catch (e) { error = String(e); }
  finally { clearTimeout(timer); fs.closeSync(stdout); fs.closeSync(stderr); }
  const ref = p => { const b = fs.readFileSync(p); return { path: path.relative(root, p).replaceAll('\\', '/'), bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; };
  const result = { id, executable, args, cwd, startedAt, endedAt: new Date().toISOString(), pid: child.pid,
    exitCode, signal, timedOut, error, identity,identityError,containment,containmentError,
    artifactStability:containmentError?'UNVERIFIED_WRITER_MAY_REMAIN':'COMMAND_TERMINAL_ONLY_NOT_ACCEPTANCE_FREEZE',
    stdout: ref(stdoutPath), stderr: ref(stderrPath), acceptance: false };
  fs.writeFileSync(path.join(dir, id + '.command.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  return result;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  if(process.argv[2]==='--coverage-scope'){
    const root=path.resolve(import.meta.dirname,'../../..'),paths=[];
    const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(e.name.endsWith('.ts'))paths.push(p);}};
    walk(path.join(root,'backend/src'));
    console.log(JSON.stringify(validateCoverageScope(paths,JSON.parse(fs.readFileSync(path.resolve(root,process.argv[3]),'utf8')))));
    process.exit(0);
  }
  const [out, id, cwd, executable, ...args] = process.argv.slice(2);
  const root = path.resolve(import.meta.dirname, '../../..');
  const result = await runCommand({ root, out, id, cwd: path.resolve(root, cwd), executable, args });
  console.log(JSON.stringify(result));
  process.exitCode = result.exitCode ?? 1;
}
