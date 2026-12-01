import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PassThrough} from 'node:stream';
import {spawnSync} from 'node:child_process';
import {captureStream} from './capture-stream.mjs';

test('static H264 frame is ready before source EOF; preserves exact stream',async()=>{
 const root=mkdtempSync(join(tmpdir(),'d103-stream-'));
 try{
  const fixture=join(root,'fixture.h264');
  const r=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=teal:s=64x64:r=10','-frames:v','1','-c:v','libx264','-tune','zerolatency','-f','h264',fixture],{timeout:10000,windowsHide:true});
  assert.equal(r.status,0,r.stderr?.toString());
  const bytes=readFileSync(fixture),source=new PassThrough();
  const out=join(root,'capture'),capture=captureStream(source,out,{readyMs:3000,maxMs:5000});
  source.write(bytes); // Intentionally hold EOF, as an idle Android capture would.
  let proof;
  try{proof=await capture.ready;}catch(error){await capture.done.catch(()=>{});throw error;}
  assert.equal(proof.source_ended,false);
  assert.equal(existsSync(join(out,'first-frame.png')),true);
  source.end();await capture.done;
  assert.deepEqual(readFileSync(join(out,'capture.h264')),bytes);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('no frame fails boundedly and emits no READY',async()=>{
 const root=mkdtempSync(join(tmpdir(),'d103-stream-'));
 try{
  const out=join(root,'capture'),source=new PassThrough();
  const capture=captureStream(source,out,{readyMs:100,maxMs:1000});
  await assert.rejects(capture.ready,/FRAME_READY_TIMEOUT/);
  await assert.rejects(capture.done,/FRAME_READY_TIMEOUT/);
  assert.equal(existsSync(join(out,'ready.json')),false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
