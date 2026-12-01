import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {inspectTypedArtifact} from './acceptance.mjs';

test('typed evidence accepts real media/XML and rejects masquerading/corruption',()=>{
 const dir=mkdtempSync(join(tmpdir(),'d103-media-test-'));
 try{
  const video=join(dir,'fixture.mkv');
  const build=spawnSync('ffmpeg',['-y','-v','error','-f','lavfi','-i','color=c=black:s=32x32:r=2','-t','1','-c:v','libx264',video],{windowsHide:true,timeout:20000,encoding:'utf8'});
  assert.equal(build.status,0,build.stderr);
  assert.doesNotThrow(()=>inspectTypedArtifact('video',readFileSync(video),video));
  const warningRun=(exe,args)=>args.includes('-count_frames')
   ? {status:0,stdout:JSON.stringify({streams:[{nb_read_frames:'2',width:32,height:32}]})}
   : {status:0,stderr:'non monotonically increasing dts warning'};
  assert.doesNotThrow(()=>inspectTypedArtifact('video',readFileSync(video),video,warningRun));
  const brokenRun=(exe,args)=>args.includes('-count_frames')
   ? {status:0,stdout:JSON.stringify({streams:[{nb_read_frames:'2',width:32,height:32}]})}
   : {status:1,stderr:'decoder error'};
  assert.throws(()=>inspectTypedArtifact('video',readFileSync(video),video,brokenRun),/video decode failed/);
  const xml=Buffer.from('<?xml version="1.0"?><hierarchy><node text="Fixture"/></hierarchy>');
  assert.doesNotThrow(()=>inspectTypedArtifact('before_tree',xml,join(dir,'tree.xml')));
  const bomXml=Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),xml]);
  assert.doesNotThrow(()=>inspectTypedArtifact('after_tree',bomXml,join(dir,'bom-tree.xml')));
  assert.throws(()=>inspectTypedArtifact('after_tree',Buffer.from('<?xml version="1.0"?><hierarchy><node></hierarchy>'),'unused'),/invalid XML/);
  assert.throws(()=>inspectTypedArtifact('video',Buffer.from('{"PASS":true}'),'unused'),/not a video/);
  assert.throws(()=>inspectTypedArtifact('before_tree',Buffer.from('{"PASS":true}'),'unused'),/not XML/);
  const damaged=join(dir,'damaged.mkv');
  writeFileSync(damaged,Buffer.from([0x1a,0x45,0xdf,0xa3,0,0]));
  assert.throws(()=>inspectTypedArtifact('video',readFileSync(damaged),damaged),/decode failed/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
