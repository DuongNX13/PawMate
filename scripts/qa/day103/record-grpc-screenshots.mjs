import http2 from 'node:http2';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {encodeVarint, frameGrpc} from './grpc-touch-lib.mjs';
import {extractGrpcPayload, extractImageBytes, isPng} from './grpc-screenshot-lib.mjs';

const [runRoot,out,secondsText]=process.argv.slice(2),seconds=Number(secondsText);
if(!runRoot||!out||!Number.isInteger(seconds)||seconds<10||seconds>180)throw Error('Invalid recorder arguments');
if(existsSync(out))throw Error('Preserve recording evidence');
const owner=JSON.parse(readFileSync(join(runRoot,'device-owner.json'),'utf8').replace(/^\uFEFF/,''));
if(owner.serial!=='emulator-5556'||!Number.isInteger(owner.grpc_port)||owner.grpc_port<=0)throw Error('Unowned gRPC emulator');
mkdirSync(out,{recursive:false});mkdirSync(join(out,'frames'));

function imageFormat(width,height){
 return Buffer.concat([Buffer.from([0x18]),encodeVarint(width),Buffer.from([0x20]),encodeVarint(height)]);
}
const requestFrame=frameGrpc(imageFormat(540,1200));
const client=http2.connect(`http://127.0.0.1:${owner.grpc_port}`);client.on('error',()=>{});
async function screenshot(){
 return new Promise((resolvePromise,rejectPromise)=>{
  const request=client.request({':method':'POST',':path':'/android.emulation.control.EmulatorController/getScreenshot','content-type':'application/grpc',te:'trailers'});
  const chunks=[];let grpcStatus='';let httpStatus=0;let settled=false;
  const rejectOnce=e=>{if(!settled){settled=true;rejectPromise(e);}};
  request.setTimeout(4000,()=>{request.close(http2.constants.NGHTTP2_CANCEL);rejectOnce(new Error('screenshot deadline'));});
  request.on('response',h=>{httpStatus=h[':status'];grpcStatus=String(h['grpc-status']??'');});
  request.on('trailers',h=>{grpcStatus=String(h['grpc-status']??grpcStatus);});request.on('data',c=>chunks.push(c));request.on('error',rejectOnce);
  request.on('end',()=>{if(settled)return;settled=true;if(httpStatus!==200||grpcStatus!=='0')rejectPromise(new Error(`screenshot rejected http=${httpStatus} grpc=${grpcStatus}`));else resolvePromise(Buffer.concat(chunks));});
  request.end(requestFrame);
 });
}

const started=Date.now();let count=0;let error=null;
writeFileSync(join(out,'owner.json'),JSON.stringify({host_pid:process.pid,emulator_pid:owner.pid,serial:owner.serial,grpc_port:owner.grpc_port,capture_source:'emulator_grpc_screenshot_poll_5fps',started_at:new Date().toISOString()},null,2));
try{
 while(Date.now()-started<seconds*1000){
  const frameStarted=Date.now();const response=await screenshot();const image=extractImageBytes(extractGrpcPayload(response));
  if(!isPng(image))throw Error('emulator screenshot is not PNG');
  const name=`frame-${String(count).padStart(6,'0')}.png`;writeFileSync(join(out,'frames',name),image);count++;
  if(count===1){writeFileSync(join(out,'first-frame.png'),image);writeFileSync(join(out,'ready.json'),JSON.stringify({status:'GRPC_FRAME_DECODED',decoder_exit:0,capture_source:'emulator_grpc_screenshot_poll_5fps',at:new Date().toISOString()},null,2));}
  await delay(Math.max(0,200-(Date.now()-frameStarted)));
 }
}catch(caught){error=caught;}finally{client.close();}
if(error||count<1){writeFileSync(join(out,'result.json'),JSON.stringify({status:'BLOCKED',reason:error?.message??'no frames',exit_code:1,frame_count:count},null,2));throw error??Error('no frames');}
const video=join(out,'video.mkv');
const mux=spawnSync('ffmpeg',['-v','error','-framerate','5','-i',join(out,'frames','frame-%06d.png'),'-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p',video],{windowsHide:true,timeout:60000,encoding:'utf8'});
writeFileSync(join(out,'mux.stderr.log'),mux.stderr??'');if(mux.status!==0)throw Error('MUX_FAILED');
const probe=spawnSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=codec_name,width,height,nb_read_frames','-of','json',video],{windowsHide:true,timeout:20000,encoding:'utf8'});
writeFileSync(join(out,'probe.stderr.log'),probe.stderr??'');if(probe.status!==0)throw Error('FINAL_PROBE_FAILED');
const stream=JSON.parse(probe.stdout??'{}').streams?.[0],frameCount=Number(stream?.nb_read_frames);
if(!Number.isInteger(frameCount)||frameCount!==count)throw Error('FINAL_PROBE_FRAME_COUNT_MISMATCH');
writeFileSync(join(out,'result.json'),JSON.stringify({status:'DECODED_REVIEW_REQUIRED',exit_code:0,capture_source:'emulator_grpc_screenshot_poll_5fps',frame_count:count,codec:stream.codec_name,width:stream.width,height:stream.height,finished_at:new Date().toISOString()},null,2));
console.log(JSON.stringify({status:'DECODED_REVIEW_REQUIRED',frames:count,video:resolve(video)}));
