import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { runCommand, captureCommandIdentity, stopOwnedCommand } from './day137-local-command.mjs';

const root=path.resolve(import.meta.dirname,'../../..');
const base='output-evidence/security/day137/d137-full-closure-20261007';
const red=process.env.DAY137_COMMAND_PARENT_ONLY_COUNTERFACTUAL==='1';
const mode=red?'red':'green';
const out=base+'/command-containment-'+mode+'-'+process.env.DAY137_COMMAND_TEST_RUN;
const nativeTest={skip:process.platform!=='win32'};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');

test('actual Windows timeout stops detached owned writer before returning command evidence',nativeTest,async()=>{
  assert(/^[a-z0-9-]{3,40}$/.test(process.env.DAY137_COMMAND_TEST_RUN),'UNIQUE_TEST_RUN_REQUIRED');
  const folder=path.join(root,out);assert(!fs.existsSync(folder),'FRESH_FIXTURE_REQUIRED');
  fs.mkdirSync(folder,{recursive:true});
  const writer=path.join(folder,'owned-child.log'),ids=path.join(folder,'child.json');
  const childFile=path.join(folder,'owned-child.mjs'),parentFile=path.join(folder,'owned-parent.mjs');
  fs.writeFileSync(childFile,"import fs from 'node:fs';setInterval(()=>fs.appendFileSync(process.argv[2],'owned child\\n'),20)",{flag:'wx'});
  fs.writeFileSync(parentFile,"import fs from 'node:fs';import {spawn} from 'node:child_process';const c=spawn(process.execPath,[process.argv[2],process.argv[3]],{detached:true,windowsHide:true,stdio:'ignore'});fs.writeFileSync(process.argv[4],JSON.stringify({pid:c.pid}));setInterval(()=>{},1000)",{flag:'wx'});
  let activeRunner=runCommand,childIdentity,result,error,cleanup;
  if(red){
    const source=fs.readFileSync(path.join(root,'scripts/qa/day137/day137-local-command.mjs'),'utf8');
    const needle='containment=stopOwnedCommand(root,identity);';assert(source.includes(needle));
    const target=path.join(folder,'counterfactual.mjs');
    fs.writeFileSync(target,source.replace(needle,"child.kill();containment={allGone:true,verdict:'RESTORED_PARENT_ONLY_DEFECT'};"),{flag:'wx'});
    activeRunner=(await import(pathToFileURL(target).href)).runCommand;
  }
  try{
    const pending=activeRunner({root,out,id:'owned-timeout',cwd:root,executable:process.execPath,
      args:[parentFile,childFile,writer,ids],timeoutMs:6000});
    // runCommand captures root synchronously. Record child identity before the
    // intentional timeout, for exact-owned cleanup even when the RED fails.
    const deadline=Date.now()+4000;
    while(!fs.existsSync(ids)&&Date.now()<deadline)await pause(40);
    assert(fs.existsSync(ids),'CHILD_NOT_CREATED');
    childIdentity=captureCommandIdentity(JSON.parse(fs.readFileSync(ids)).pid,process.execPath);
    assert(childIdentity,'CHILD_IDENTITY_REQUIRED');
    result=await pending;
    assert.equal(result.timedOut,true);assert.equal(result.containment?.allGone,true);
    assert(!result.containmentError);
    assert(fs.existsSync(writer),'WRITER_READY');const before=sha(writer);await pause(200);
    assert.equal(sha(writer),before,'DETACHED_WRITER_SURVIVED_TIMEOUT');
    assert.equal(captureCommandIdentity(childIdentity.pid,process.execPath),null,'CHILD_STILL_RUNNING');
  }catch(e){error=String(e);throw e;}
  finally{
    if(childIdentity&&captureCommandIdentity(childIdentity.pid,process.execPath))cleanup=stopOwnedCommand(root,childIdentity);
    else cleanup={allGone:true,verdict:'ALREADY_STOPPED'};
    assert.equal(cleanup.allGone,true);
    fs.writeFileSync(path.join(folder,'regression.json'),JSON.stringify({mode,error,result,childIdentity,cleanup,
      fullDay137Acceptance:false},null,2)+'\n',{flag:'wx'});
  }
});
test('ownership mismatch refuses unrelated/reused identity without killing it',nativeTest,()=>{
  const own=captureCommandIdentity(process.pid,process.execPath);assert(own);
  assert.throws(()=>stopOwnedCommand(root,{...own,cimStart:'2000-01-01T00:00:00.0000000Z'}));
  assert(captureCommandIdentity(process.pid,process.execPath));
});
test('null identity fails closed before any kill',()=>{
  assert.throws(()=>stopOwnedCommand(root,null),/NO_OWNED_IDENTITY_NO_KILL/);
});
