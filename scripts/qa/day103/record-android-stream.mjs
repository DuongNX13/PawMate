import {spawn,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {captureStream} from './capture-stream.mjs';
const [run,out,secondsText]=process.argv.slice(2),seconds=Number(secondsText);
if(!run||!out||!Number.isInteger(seconds)||seconds<10||seconds>180)throw Error('Invalid recorder arguments');
const owner=JSON.parse(readFileSync(join(run,'device-owner.json'),'utf8').replace(/^\uFEFF/,''));
if(owner.serial!=='emulator-5556')throw Error('Unowned serial');
const adb='C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const id='d103-record-'+process.pid,remote='/data/local/tmp/'+id+'.pid';
const args=['-s',owner.serial,'exec-out','sh','-c',`echo $$ > ${remote}; exec screenrecord --output-format=h264 --time-limit ${seconds} -`];
const producer=spawn(adb,args,{windowsHide:true,stdio:['ignore','pipe','pipe']});
let stderr='';producer.stderr.on('data',b=>stderr+=b.toString());
const exit=new Promise(resolve=>{producer.on('error',()=>resolve(-1));producer.on('close',resolve);});
const capture=captureStream(producer.stdout,out,{readyMs:15000,maxMs:(seconds+10)*1000});
writeFileSync(join(out,'owner.json'),JSON.stringify({host_pid:producer.pid,serial:owner.serial,remote_pid_file:remote,command:args,started_at:new Date().toISOString()},null,2));
try{
 await capture.ready;
 const result=await capture.done;
 const code=await exit;if(code!==0)throw Error('SCREENRECORD_EXIT_'+code);
 const video=join(out,'video.mkv');
 const mux=spawnSync('ffmpeg',['-v','error','-f','h264','-i',join(out,'capture.h264'),'-c:v','copy',video],{windowsHide:true,timeout:20000,encoding:'utf8'});
 writeFileSync(join(out,'mux.stderr.log'),mux.stderr??'');if(mux.status!==0)throw Error('MUX_FAILED');
 const decode=spawnSync('ffmpeg',['-v','error','-i',video,'-f','null','-'],{windowsHide:true,timeout:20000,encoding:'utf8'});
 writeFileSync(join(out,'decode.stderr.log'),decode.stderr??'');
 if(decode.status!==0)throw Error('FINAL_DECODE_FAILED');
 const probe=spawnSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=codec_name,width,height,nb_read_frames','-of','json',video],{windowsHide:true,timeout:20000,encoding:'utf8'});
 writeFileSync(join(out,'probe.stderr.log'),probe.stderr??'');
 if(probe.status!==0)throw Error('FINAL_PROBE_FAILED');
 let stream;
 try{stream=JSON.parse(probe.stdout??'{}').streams?.[0];}catch{throw Error('FINAL_PROBE_INVALID_JSON');}
 const frameCount=Number(stream?.nb_read_frames);
 if(!Number.isInteger(frameCount)||frameCount<1||stream?.codec_name!=='h264'||stream?.width<1||stream?.height<1)throw Error('FINAL_PROBE_NO_VALID_VIDEO');
 writeFileSync(join(out,'result.json'),JSON.stringify({...result,status:'DECODED_REVIEW_REQUIRED',exit_code:0,decode_exit_code:decode.status,decode_stderr_bytes:Buffer.byteLength(decode.stderr??''),frame_count:frameCount,codec:stream.codec_name,width:stream.width,height:stream.height,timing:'raw H264 remux timestamps are nominal; do not use video duration as elapsed-time oracle',finished_at:new Date().toISOString()},null,2));
}catch(error){
 capture.stop();await capture.done.catch(()=>{});
 const pid=spawnSync(adb,['-s',owner.serial,'shell','cat',remote],{windowsHide:true,timeout:2000,encoding:'utf8'}).stdout?.trim();
 if(/^\d+$/.test(pid??'')){
  const cmd=spawnSync(adb,['-s',owner.serial,'shell','cat','/proc/'+pid+'/cmdline'],{windowsHide:true,timeout:2000,encoding:'utf8'}).stdout;
  if(cmd?.includes('screenrecord')&&cmd.includes('--output-format=h264'))spawnSync(adb,['-s',owner.serial,'shell','kill','-INT',pid],{windowsHide:true,timeout:2000});
 }
 producer.kill();writeFileSync(join(out,'result.json'),JSON.stringify({status:'BLOCKED',reason:error.message,exit_code:1},null,2));process.exitCode=1;
}finally{writeFileSync(join(out,'producer.stderr.log'),stderr);}
