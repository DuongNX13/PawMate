import net from 'node:net';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

// Approved v2 candidate: emulator hardware events, NOT adb input/ACTION_CLICK.
const [runRoot,recipePath]=process.argv.slice(2);
if(!runRoot||!recipePath)throw Error('runRoot recipe.json required');
const owner=JSON.parse(readFileSync(resolve(runRoot,'device-owner.json'),'utf8').replace(/^\uFEFF/,''));
if(owner.serial!=='emulator-5556')throw Error('Unsupported/unowned serial');
const recipe=JSON.parse(readFileSync(recipePath,'utf8').replace(/^\uFEFF/,''));
if(!/^[a-zA-Z0-9_-]+$/.test(recipe.id)||!['tap','double-tap','swipe','scroll','back'].includes(recipe.kind))throw Error('Invalid recipe');
if(typeof recipe.source_checkpoint!=='string'||!existsSync(resolve(runRoot,recipe.source_checkpoint)))throw Error('Observed checkpoint required');
const out=resolve(runRoot,`gesture-${recipe.id}.json`);
if(existsSync(out))throw Error('Preserve first attempt');
const coordinateKeys=recipe.kind==='back'?[]:['x','y',...(['swipe','scroll'].includes(recipe.kind)?['end_x','end_y']:[]),...(recipe.kind==='scroll'?['x2','y2','end_x2','end_y2']:[])];
for(const key of coordinateKeys)if(!Number.isInteger(recipe[key])||recipe[key]<0||recipe[key]>32767)throw Error(`Invalid ${key}`);
const evidence={input_method:'automated_native_gesture',driver:'emulator-console-event-send',recipe,started_at:new Date().toISOString(),commands:[],exit_code:1};
const socket=net.createConnection({host:'127.0.0.1',port:5556});
socket.setEncoding('utf8');let buffer='';let waiter;
socket.on('data',chunk=>{buffer+=chunk;if(waiter)waiter();});
socket.on('error',()=>{if(waiter)waiter();});
async function response(){
 const until=Date.now()+3000;
 while(!/(?:^|\n)(?:OK|KO[^\r\n]*)\r?\n/.test(buffer)){
  if(Date.now()>=until||socket.destroyed)throw Error('Console deadline/disconnect');
  await Promise.race([new Promise(r=>{waiter=r;}),delay(50)]);waiter=null;
 }
 const match=buffer.match(/(?:^|\n)(OK|KO[^\r\n]*)\r?\n/);const data=buffer.slice(0,match.index+match[0].length);buffer=buffer.slice(data.length);
 if(match[1]!=='OK')throw Error(data.trim());return data;
}
async function command(text,privateCommand=false){
 const at=performance.now();socket.write(text+'\n');const reply=await response();
 evidence.commands.push({command:privateCommand?'auth [REDACTED]':text,host_monotonic_ms:at,response:privateCommand?'OK':reply});
}
async function event(values){await command('event send '+values.join(' ')+' EV_SYN:0:0');}
async function down(x,y){await event(['EV_ABS:ABS_MT_SLOT:0','EV_ABS:ABS_MT_TRACKING_ID:17','EV_ABS:ABS_MT_TOOL_TYPE:0',`EV_ABS:ABS_MT_POSITION_X:${x}`,`EV_ABS:ABS_MT_POSITION_Y:${y}`,'EV_ABS:ABS_MT_PRESSURE:80','EV_ABS:ABS_MT_TOUCH_MAJOR:8','EV_KEY:BTN_TOUCH:1']);}
async function up(){await event(['EV_ABS:ABS_MT_TRACKING_ID:-1','EV_KEY:BTN_TOUCH:0']);}
async function twoDown(x1,y1,x2,y2){
 // Android's type-B multitouch protocol needs the first contact to be
 // committed before the second slot is introduced.  Publishing both slots
 // in one SYN frame was observed as touch start/end without a scroll event.
 await event(['EV_ABS:ABS_MT_SLOT:0','EV_ABS:ABS_MT_TRACKING_ID:17','EV_ABS:ABS_MT_TOOL_TYPE:0',`EV_ABS:ABS_MT_POSITION_X:${x1}`,`EV_ABS:ABS_MT_POSITION_Y:${y1}`,'EV_ABS:ABS_MT_PRESSURE:80','EV_ABS:ABS_MT_TOUCH_MAJOR:8','EV_KEY:BTN_TOUCH:1']);
 await delay(20);
 await event(['EV_ABS:ABS_MT_SLOT:1','EV_ABS:ABS_MT_TRACKING_ID:18','EV_ABS:ABS_MT_TOOL_TYPE:0',`EV_ABS:ABS_MT_POSITION_X:${x2}`,`EV_ABS:ABS_MT_POSITION_Y:${y2}`,'EV_ABS:ABS_MT_PRESSURE:80','EV_ABS:ABS_MT_TOUCH_MAJOR:8']);
}
async function twoUp(){
 await event(['EV_ABS:ABS_MT_SLOT:1','EV_ABS:ABS_MT_TRACKING_ID:-1']);
 await delay(20);
 await event(['EV_ABS:ABS_MT_SLOT:0','EV_ABS:ABS_MT_TRACKING_ID:-1','EV_KEY:BTN_TOUCH:0']);
}
try{
 const greeting=await response();
 if(greeting.includes('Authentication required')){
  const token=readFileSync('C:/Users/duongnx/.emulator_console_auth_token','utf8').trim();
  await command('auth '+token,true);
 }
 evidence.action_started_at=new Date().toISOString();
 if(recipe.kind==='back'){
  // The touch device does not advertise KEY_BACK. Use TalkBack's documented
  // down-then-left gesture through the same touch input device.
  await down(24000,12000);
  for(let i=1;i<=10;i++){await delay(15);await event([`EV_ABS:ABS_MT_POSITION_Y:${12000+i*1100}`]);}
  for(let i=1;i<=10;i++){await delay(15);await event([`EV_ABS:ABS_MT_POSITION_X:${24000-i*1500}`]);}
  await up();
 }else if(recipe.kind==='swipe'){
  await down(recipe.x,recipe.y);
  for(let i=1;i<=12;i++){await delay(15);await event([`EV_ABS:ABS_MT_POSITION_X:${Math.round(recipe.x+(recipe.end_x-recipe.x)*i/12)}`,`EV_ABS:ABS_MT_POSITION_Y:${Math.round(recipe.y+(recipe.end_y-recipe.y)*i/12)}`]);}
  await up();
 }else if(recipe.kind==='scroll'){
  await twoDown(recipe.x,recipe.y,recipe.x2,recipe.y2);
  for(let i=1;i<=16;i++){
   await delay(18);
   await event(['EV_ABS:ABS_MT_SLOT:0',`EV_ABS:ABS_MT_POSITION_X:${Math.round(recipe.x+(recipe.end_x-recipe.x)*i/16)}`,`EV_ABS:ABS_MT_POSITION_Y:${Math.round(recipe.y+(recipe.end_y-recipe.y)*i/16)}`,'EV_ABS:ABS_MT_SLOT:1',`EV_ABS:ABS_MT_POSITION_X:${Math.round(recipe.x2+(recipe.end_x2-recipe.x2)*i/16)}`,`EV_ABS:ABS_MT_POSITION_Y:${Math.round(recipe.y2+(recipe.end_y2-recipe.y2)*i/16)}`]);
  }
  await twoUp();
 }else{
  for(let i=0;i<(recipe.kind==='double-tap'?2:1);i++){await down(recipe.x,recipe.y);await delay(65);await up();if(i===0)await delay(90);}
 }
 evidence.exit_code=0;
}catch(error){evidence.error=error.message;process.exitCode=1;}
finally{socket.destroy();evidence.finished_at=new Date().toISOString();writeFileSync(out,JSON.stringify(evidence,null,2));}
// Sending events is never itself a behavioral PASS.
console.log(JSON.stringify({exit_code:evidence.exit_code,evidence:out,verdict:'INPUT_SENT_REQUIRES_ORACLE'}));
