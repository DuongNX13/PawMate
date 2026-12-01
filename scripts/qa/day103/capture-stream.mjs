import {spawnSync} from 'node:child_process';
import {mkdirSync,createWriteStream,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {finished} from 'node:stream/promises';
import {createHash} from 'node:crypto';

// QA only. Decode a finite prefix of the same ongoing stream being saved.
// Only the preview decoder receives EOF; the recording source stays open.
export function captureStream(source,out,{readyMs=15000,maxMs=180000}={}){
 mkdirSync(out,{recursive:false});
 const raw=createWriteStream(join(out,'capture.h264'),{flags:'wx'});
 let resolveReady,rejectReady,settled=false,bytes=0,failure=null,prefix=Buffer.alloc(0),attempts=0;
 const started=performance.now();
 const ready=new Promise((a,b)=>{resolveReady=a;rejectReady=b;});ready.catch(()=>{});
 const fail=error=>{failure??=error;if(!settled){settled=true;rejectReady(error);}source.destroy(error);};
 raw.on('error',fail);
 const readiness=setTimeout(()=>fail(Error('FRAME_READY_TIMEOUT')),readyMs);
 const lifetime=setTimeout(()=>fail(Error('CAPTURE_TIMEOUT')),maxMs);
 function preview(){
  if(settled||!prefix.length)return;
  if(++attempts>64)throw Error('PREFIX_ATTEMPT_LIMIT');
  // A static screen may emit exactly one IDR with no subsequent start code.
  // Let the finite decoder validate the entire prefix; incomplete chunks are
  // rejected by stderr/status rather than deleting the last (only) picture.
  const complete=prefix;
  const result=spawnSync('ffmpeg',['-v','error','-threads','1','-f','h264','-i','pipe:0','-frames:v','1','-f','image2pipe','-c:v','png','pipe:1'],{input:complete,windowsHide:true,timeout:2000,maxBuffer:20000000});
  writeFileSync(join(out,'decode-'+attempts+'.stderr.log'),result.stderr??Buffer.alloc(0));
  if(performance.now()-started>readyMs)throw Error('FRAME_READY_TIMEOUT');
  if(result.status!==0||result.stderr?.toString().trim()||!result.stdout?.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return;
  writeFileSync(join(out,'first-frame.png'),result.stdout,{flag:'wx'});
  const proof={status:'STREAM_FRAME_DECODED',at:new Date().toISOString(),source_bytes:bytes,prefix_bytes:complete.length,prefix_sha256:createHash('sha256').update(complete).digest('hex'),decoder_exit:0,decoder_errors:false,source_ended:source.readableEnded};
  writeFileSync(join(out,'ready.json'),JSON.stringify(proof,null,2),{flag:'wx'});
  settled=true;resolveReady(proof);clearTimeout(readiness);prefix=null;
 }
 const done=(async()=>{
  try{
   for await(const chunk of source){
    bytes+=chunk.length;
    if(!raw.write(chunk))await once(raw,'drain');
    if(!settled){
     if(prefix.length+chunk.length>8000000)throw Error('PREFIX_SIZE_LIMIT');
     prefix=Buffer.concat([prefix,chunk]);preview();
    }
   }
   raw.end();await finished(raw);
   if(!settled)throw Error('NO_DECODABLE_FRAME');
   if(failure)throw failure;
   return {status:'RAW_STREAM_SAVED_REVIEW_REQUIRED',bytes};
  }catch(error){fail(error);raw.destroy();await finished(raw).catch(()=>{});throw error;}
  finally{clearTimeout(readiness);clearTimeout(lifetime);}
 })();done.catch(()=>{});
 return {ready,done,stop:()=>fail(Error('CAPTURE_CANCELLED'))};
}
