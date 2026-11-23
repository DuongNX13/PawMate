import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFile, execFileSync, spawn} from 'node:child_process';
import {promisify} from 'node:util';
import readline from 'node:readline';
import {setTimeout as sleep} from 'node:timers/promises';
import {ROOT, read, ref} from '../day113/reconcile.mjs';
import {selectedDeviceContacts} from './talkback-kernel-replay.mjs';
import {collectorEvents} from './notification-permission.mjs';
import {awaitTalkBackReady} from './talkback-readiness.mjs';
import {stopOwnedProcess} from './process-lifecycle.mjs';
import {bounds, correlatedFocus, deviceTree, discoverAppTarget, exactEngineTap, exactNativeTarget} from './talkback-native-evidence.mjs';
import {awaitStageReply} from './talkback-journey-runner.mjs';
import {inWindow, judgeOperatorStage, stageInstruction, touchDownTimes} from './talkback-operator.mjs';

const exec = promisify(execFile);
const pkg = 'com.pawmate.pawmate_mobile', serial = 'emulator-5556';
const sdk = 'C:/Users/duongnx/AppData/Local/Android/Sdk';
const adb = sdk + '/platform-tools/adb.exe', bridge = 'files/day122-passive';
const c5 = 'output-evidence/ui-v033-v034-runtime/day-122/c3-q3-home-20261120-c5';
const driver = 'scripts/qa/day103/native-gesture.mjs';
const recorder = 'scripts/qa/day103/record-android-stream.mjs';
const clock = Date.now;
const nfc = s => s.normalize('NFC');
const parse = body => JSON.parse(body.replace(/^\uFEFF/,''));
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const append = (file, data) => fs.appendFileSync(file, JSON.stringify(data)+'\n');
const jsonl = body => body.trim().split(/\r?\n/).filter(Boolean).map(parse);

export function prepareCaseEvidence(dir,identity) {
  fs.mkdirSync(dir);
  write(path.join(dir,'case-plan.json'),identity);
}

async function poll(f, ms, reason) {
  const end = clock()+ms;
  do { const value=await f(); if(value) return value; await sleep(120); } while(clock()<end);
  throw Error(reason);
}
function owner(pid) {
  const raw = execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
    `$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}';if($p){@{pid=$p.ProcessId;start=$p.CreationDate.ToUniversalTime().ToString('o');exe=$p.ExecutablePath;command=$p.CommandLine}|ConvertTo-Json -Compress}`],
  {windowsHide:true,encoding:'utf8',timeout:5000}).trim();
  return raw ? parse(raw) : null;
}
function worker(casePath, name, executable, args, extra = {}) {
  const stdout=fs.openSync(path.join(casePath,name+'.stdout.log'),'wx'), stderr=fs.openSync(path.join(casePath,name+'.stderr.log'),'wx');
  const child=spawn(executable,args,{windowsHide:true,cwd:'D:/mp/PawMate/mobile',
    env:{...process.env,...extra},stdio:['ignore',stdout,stderr]});
  const w={name,child,closed:false,exit:null};
  w.done=new Promise(resolve=>{child.once('error',e=>{w.error=e.message;});child.once('close',code=>{
    w.closed=true;w.exit=code;fs.closeSync(stdout);fs.closeSync(stderr);resolve(code);
  });});
  w.owner=child.pid ? owner(child.pid) : null;
  write(path.join(casePath,name+'-owner.json'),{...w.owner,args});
  return w;
}
async function stopWorker(w) {
  if(!w || w.closed) return;
  if(!w.owner && !owner(w.child.pid)) return;
  stopOwnedProcess({owner:w.owner,closed:()=>w.closed,lookup:()=>owner(w.child.pid),
    terminate:()=>execFileSync('taskkill.exe',['/PID',String(w.child.pid),'/T','/F'],
      {windowsHide:true,timeout:12000,stdio:'pipe'})});
  await poll(()=>w.closed,6500,'owned worker still open: '+w.name);
}
export function admission(runPath, buildPath) {
  const c5pin=read(c5+'/home-host-preflight.json').collector;
  const builds=parse(fs.readFileSync(path.join(buildPath,'apk.json'),'utf8'));
  const qa=JSON.parse(fs.readFileSync(path.join(buildPath,'build-inputs.json'),'utf8'));
  assert.deepEqual(ref(qa.gate.path),qa.gate);
  assert.deepEqual(ref(builds.apk.path),builds.apk);
  assert.deepEqual(ref(builds.target.path),builds.target);
  assert.deepEqual(ref(builds.inputs.path),builds.inputs);
  for(const pin of qa.inputs) assert.deepEqual(ref(pin.path),pin);
  assert.deepEqual(ref(c5pin.path),c5pin);
  // Compare to the hashes that governed the already accepted c5, not merely
  // to a fresh read of the same executable about to be dispatched.
  assert.equal(ref(driver).sha256,'6e78d8ab42e06225621c7e95f010e51cb9c9d1a527af89ed94c3a8f542129be1');
  assert.equal(ref(recorder).sha256,'f3a0beed74ada5ef650803655d76d2622ebce2b30f9d1b64dcd7764f01ae73f0');
  if (qa.deviation) {
    assert.equal(qa.deviation.id, 'D122-TB-RESCUE-001');
    for (const pin of [qa.deviation.preimage, qa.deviation.screen]) assert.deepEqual(ref(pin.path), pin);
  }
  return {runPath,buildPath,builds,collector:c5pin,driver:ref(driver),recorder:ref(recorder),deviation:qa.deviation};
}

export function androidDevice(config, {operator = false} = {}) {
  const {runPath,builds,collector}=config;
  const io=path.join(runPath,'device-adb.jsonl');
  const cli=async (args,{readOnly=false,timeout=5000,binary=false}={})=>{
    for(let attempt=1;;attempt++){
      const started=clock();
      try {
        const {stdout}=await exec(adb,['-s',serial,...args],{windowsHide:true,
          timeout,encoding:binary?'buffer':'utf8',maxBuffer:26e6});
        append(io,{journey:s?.identity.journey,args,attempt,started,finished:clock(),exit:0});
        return binary?stdout:stdout.trim();
      } catch(e){
        append(io,{journey:s?.identity.journey,args,attempt,started,finished:clock(),
          exit:e.code??null,timeout:e.killed===true,stderr:e.stderr?.toString().slice(0,1000)});
        // adb exit 255 with empty stderr is the same transient client blip as 'device offline'.
        const blip=e.code===255 && !(e.stderr?.toString()??'').trim();
        if(!readOnly || !(e.killed || blip || /device offline/.test(e.stderr?.toString()??'')) || attempt===4) throw e;
        await sleep(2000); // Q4: only explicit read-only invocations may retry (timeout or a transient adb 'device offline' blip).
      }
    }
  };
  const readShell = command => cli(['shell',command],{readOnly:true});
  const shell = command => cli(['shell',command]);
  let s;
  const local = name => path.join(s.dir,name);
  const save = (name,data) => write(local(name+'.json'),data);
  const log = (name,data) => append(local(name+'.jsonl'),data);
  const bodyRead = target => readShell(`run-as ${pkg} sh -c 'if test -f ${bridge}/${target};then cat ${bridge}/${target};else echo PENDING;fi'`);
  const bodyJson = async target => {
    const data=await bodyRead(target+'.json');return data==='PENDING'?null:parse(data);
  };
  const send = async (filename, packet) => {
    assert(/^[a-z0-9-]+\.json$/.test(filename));
    write(local(filename),packet);
    const tmp=`${s.remote}/${filename}`;
    await cli(['push',local(filename),tmp]);
    await shell(`run-as ${pkg} sh -c 'cp ${tmp} ${bridge}/${filename}.tmp && mv ${bridge}/${filename}.tmp ${bridge}/${filename}'`);
  };
  const events=async()=>collectorEvents(await readShell(`if test -f ${s.remote}/screen.xml.events.jsonl;then cat ${s.remote}/screen.xml.events.jsonl;else echo PENDING;fi`));
  const query = async (op,payload={}) => {
    assert(s.ready && !s.drive.closed,'Active app observer required');
    const sequence=++s.sequence;
    await send(`request-${sequence}.json`,{run:s.identity.run,sequence,op,...payload});
    if(op==='release') return;
    const a=await poll(async()=>{assert(!s.drive.closed,'App observer exited before answer');
      // The Vet granted-location fixture reinstalls the app; run-as fails until it finishes. That is "not answered yet".
      try{return await bodyJson('answer-'+sequence);}catch(e){if(s.drive.closed)throw e;return null;}},6000,'Missing app observation '+op);
    save('answer-'+sequence,a);
    assert(a.run===s.identity.run && a.journey===s.identity.journey,'Wrong app response identity');
    if(op!=='stage') assert.equal(a.sequence,sequence);
    return a;
  };
  const service= async()=>({services:await readShell('dumpsys accessibility'),
    touch:await readShell('settings get secure touch_exploration_enabled'),
    enabled:await readShell('settings get secure accessibility_enabled'),
    configured:await readShell('settings get secure enabled_accessibility_services')});
  const sample=async()=>{
    let xml;
    if(s.roll){
      // A fresh segment has no screen.xml for a moment; the previous one is still valid.
      for(const seg of [...s.roll.collectors].reverse().slice(0,2)){
        try{xml=await readShell(`cat ${seg.dir}/screen.xml`);break;}catch(e){if(seg===s.roll.collectors[0])throw e;}
      }
    } else xml=await readShell(`cat ${s.remote}/screen.xml`);
    return {tree:deviceTree(xml,s.identity.run,s.identity.journey),xml};
  };
  const id=()=>({run:s.identity.run,journey:s.identity.journey,pid:s.collectorPid,lower:s.collectorStart});
  const currentFocus=async()=>correlatedFocus((await sample()).tree,await events(),id());
  const deviceClock=async()=>{
    const v=await readShell('cat /proc/uptime; date +%s%3N');
    const [uptime,wall]=v.split(/\r?\n/);
    const result={uptime:Math.round(parseFloat(uptime)*1000),wall:Number(wall)};
    assert(Number.isSafeInteger(result.uptime)&&Number.isSafeInteger(result.wall));
    return result;
  };
  const axis=(v,total)=>Math.max(0,Math.min(32767,Math.round(v*32767/(total-1))));
  async function dispatch(kind,target) {
    assert(clock()<s.deadline,'Case action time exhausted');
    const {xml,tree}=await sample();
    const id=`${s.identity.journey.toLowerCase()}-a${++s.actionNumber}`;
    const before=await deviceClock();
    assert(before.uptime-tree.uptime<3000 && tree.uptime<=before.uptime+30,'Before-action tree stale');
    const pre=local(id+'-before.xml');
    fs.writeFileSync(pre,xml,{flag:'wx'});
    // 'swipe-left' reuses the pinned driver's swipe with reversed travel (previous item).
    const recipe={id,kind:kind==='swipe-left'?'swipe':kind,source_checkpoint:path.relative(runPath,pre).replaceAll('\\','/')};
    if(kind==='swipe')Object.assign(recipe,{x:11300,y:15000,end_x:21700,end_y:15000,direction:'next'});
    if(kind==='swipe-left')Object.assign(recipe,{x:21700,y:15000,end_x:11300,end_y:15000,direction:'previous'});
    // 'u'/'v' = TalkBack two-finger scroll (forward/back), the standard way to reveal off-screen controls.
    if(kind==='scroll-down'||kind==='scroll-up'){
      const down=kind==='scroll-down';
      Object.assign(recipe,{kind:'scroll',x:12000,y:down?22000:10000,end_x:12000,end_y:down?10000:22000,x2:21000,y2:down?22000:10000,end_x2:21000,end_y2:down?10000:22000});
    }
    if(kind==='double-tap' || kind==='tap'){
      const [x0,y0,x1,y1]=kind==='tap'?bounds(target.node):[0,0,1,1];
      // TalkBack global double tap: neutral contact within the foreground
      // display. A touched key uses its own current Android IME bounds.
      recipe.x=kind==='tap'?axis((x0+x1)/2,1080):16000;
      recipe.y=kind==='tap'?axis((y0+y1)/2,2400):5200;
    }
    save(id+'-recipe',recipe);
    const contact={id,kind,before:before.uptime-20,after:0,wallStart:before.wall,pre:ref(pre),target:target?.node??null};
    s.dispatches.push(contact);
    let driverExit;
    try {
      const {stdout}=await exec(process.execPath,[path.join(ROOT,driver),runPath,local(id+'-recipe.json')],
        {windowsHide:true,timeout:6000,encoding:'utf8'});
      driverExit=parse(stdout).exit_code;
    } finally {
      const after=await deviceClock();contact.after=after.uptime+20;contact.wallDispatchEnd=after.wall;
      const driverLog=path.join(runPath,`gesture-${id}.json`);
      if(fs.existsSync(driverLog)) contact.driver=ref(driverLog);
      log('dispatched',contact);
    }
    assert.equal(driverExit,0);
    assert.equal(parse(fs.readFileSync(path.join(runPath,`gesture-${id}.json`),'utf8')).input_method,'automated_native_gesture');
    return contact;
  }
  const finishAction=async(receipt,proof)=>{
    const {tree,xml}=await poll(async()=>{const snapshot=await sample();return snapshot.tree.uptime>receipt.after?snapshot:null;},2400,'Missing post-action tree');
    const post=local(receipt.id+'-after.xml');fs.writeFileSync(post,xml,{flag:'wx'});
    log('actions',{run:s.identity.run,journey:s.identity.journey,id:receipt.id,kind:receipt.kind,
      before:receipt.pre,after:ref(post),treeUptime:tree.uptime,driver:receipt.driver,proof});
  };
  const resolveTarget=async(labels,ime=false)=>poll(async()=>exactNativeTarget((await sample()).tree,{labels,packageName:pkg,ime}),
    3500,'Exact visible accessible target missing: '+labels.join(' | '));
  const imeVisible=async()=> (await sample()).tree.windows.some(w=>w.type==='2'&&w.nodes.length);
  const fieldValue=async field=>(await query('field',{field})).value;
  const forceSetup=async()=>{
    assert((await readShell('getprop ro.build.version.sdk'))==='35');
    assert((await readShell('wm size')).endsWith('1080x2400'));
    assert.match(await readShell('wm density'),/Override density: 480/);
    assert.equal(await readShell('settings get global airplane_mode_on'),'1');
    assert.equal(await readShell('settings get global wifi_on'),'0');
  };
  // ---- Operator lane: rolling evidence + per-stage judgement -------------------
  // The pinned collector and recorder each stop after 180 s, so a person-paced case
  // is covered by back-to-back segments. Gaps are measured and surfaced, never hidden.
  const SEGMENT_MS=120000, SEGMENT_SECONDS=120, STAGE_BUDGET_MS=600000;
  let touchChecked=false;
  const eventsAt=async dir=>collectorEvents(await readShell(`if test -f ${dir}/screen.xml.events.jsonl;then cat ${dir}/screen.xml.events.jsonl;else echo PENDING;fi`));
  const allCollectorEvents=async()=>{
    const out=[];
    for(const seg of s.roll.collectors) out.push(...await eventsAt(seg.dir));
    return out;
  };
  function startRollers(jar){
    const roll=s.roll={stop:false,error:null,collectors:[],videos:[]};
    const collectorLoop=async()=>{
      for(let n=1;!roll.stop;n++){
        const dir=`${s.remote}/seg${n}`;
        assert(!(await readShell('ps -A -o ARGS')).includes('Day103AccessibilityDump'),'Concurrent collector detected');
        await shell(`mkdir ${dir}`);
        await shell(`setsid env CLASSPATH=${jar} app_process /system/bin Day103AccessibilityDump observe --output ${dir}/screen.xml --expected-package ${pkg} --run-id ${s.identity.run} --case-id ${s.identity.journey} --ready-timeout-ms 5000 --observe-ms ${SEGMENT_MS} >${dir}/stdout.log 2>${dir}/stderr.log </dev/null & echo $! > ${dir}/pid`);
        const ready=await poll(async()=>{const rows=await eventsAt(dir);assert(!rows.some(e=>e.stage==='FINISHED'),'Collector finished before READY');return rows.find(e=>e.stage==='READY');},9500,'Collector segment not ready');
        assert(ready.run_id===s.identity.run&&ready.case_id===s.identity.journey);
        const segment={n,dir,pid:ready.pid,from:ready.device_uptime_ms,to:ready.device_uptime_ms+SEGMENT_MS};
        roll.collectors.push(segment);
        await sleep(SEGMENT_MS);
        const final=await poll(async()=>(await eventsAt(dir)).findLast(e=>e.stage==='FINISHED'),30000,'No collector termination receipt');
        assert(final.exit_code===0&&final.cleanup_complete&&final.pid===ready.pid,'Collector segment not closed cleanly');
        segment.closed=true;
        await sleep(400);
      }
    };
    const videoLoop=async()=>{
      for(let n=1;!roll.stop;n++){
        const out=local('video-'+n);
        const w=worker(s.dir,'recorder-'+n,process.execPath,[path.join(ROOT,recorder),runPath,out,String(SEGMENT_SECONDS)]);
        roll.videos.push({n,w,out});
        await poll(()=>w.closed,(SEGMENT_SECONDS+60)*1000,'Recorder segment close timeout');
        const result=parse(fs.readFileSync(path.join(out,'result.json'),'utf8'));
        assert(w.exit===0&&result.status==='DECODED_REVIEW_REQUIRED'&&result.frame_count>0,'Recorder segment evidence incomplete');
      }
    };
    roll.done=Promise.all([collectorLoop(),videoLoop()]).catch(e=>{roll.error=e;});
  }
  const kernelDowns=()=>touchDownTimes(fs.readFileSync(local('kernel-input.stdout.log'),'utf8'));
  async function confirmMouseIsTouch(){
    if(touchChecked||process.env.D122_OPERATOR_AUTO==='1') return;
    // Watch every input node: the emulator exposes one virtual touch node per finger,
    // so a mouse click may land somewhere other than the node the kernel log follows.
    const probe=worker(s.dir,'mouse-probe',adb,['-s',serial,'shell','getevent','-lt']);
    console.log('\n>>> KIỂM TRA CHUỘT: hãy CLICK 1 lần bất kỳ vào màn hình emulator (trong 180 giây).');
    const down=/\/dev\/input\/event(\d+):\s+EV_ABS\s+ABS_MT_TRACKING_ID\s+(?!ffffffff)[0-9a-f]{8}/i;
    let hit;
    try{hit=await poll(async()=>down.exec(fs.readFileSync(local('mouse-probe.stdout.log'),'utf8')),180000,'No touch contact');}
    catch{
      save('input-devices',{getevent_p:await readShell('getevent -p')});
      throw new Error('No mouse click was seen on any input node; see input-devices.json');
    } finally {await stopWorker(probe);}
    if(hit[1]!=='2') throw new Error('Mouse clicks arrive on /dev/input/event'+hit[1]+', not event2');
    touchChecked=true;
    console.log('>>> Chuột đã được nhận là cảm ứng (event2). Tiếp tục.\n');
  }
  // A mouse double-click is too slow for TalkBack's double-tap recogniser, so the person
  // focuses with the mouse and asks the host for the proven console-injected gesture:
  // 'd' = double tap on the focused control, 's' = swipe right (next item).
  function startHotkeys(){
    const keys={d:'double-tap',s:'swipe',a:'swipe-left',b:'back',u:'scroll-down',v:'scroll-up'};
    let chain=Promise.resolve();
    const handle=line=>{
      const text=line.trim();
      const kind=keys[text.toLowerCase()];
      // 't:<text>' / 'k:<KEYCODE>' type through the virtual hardware keyboard (no touch involved).
      const typed=/^t:(.+)$/.exec(text), keycode=/^k:(KEYCODE_[A-Z_]+)$/.exec(text);
      // 'p:<x>,<y>' touch-explores the pixel under that point (focus without activating).
      const point=/^p:(\d+),(\d+)$/.exec(text);
      if(!kind&&!typed&&!keycode&&!point) return;
      chain=chain.then(async()=>{
        try{
          if(point){
            const [x,y]=[Number(point[1]),Number(point[2])];
            const receipt=await dispatch('tap',{node:{bounds:`[${x-1},${y-1}][${x+1},${y+1}]`}});
            await finishAction(receipt,{operatorHotkey:text});
          }
          else if(typed) await shell(`input text '${typed[1].replaceAll("'",'').replaceAll(' ','%s')}'`);
          else if(keycode) await shell('input keyevent '+keycode[1]);
          else {
            const receipt=await dispatch(kind,null);
            await finishAction(receipt,{operatorHotkey:kind});
          }
          console.log(`    · đã bơm ${text}`);
        }catch(e){console.log('    ! cử chỉ lỗi, thử lại: '+e.message.split('\n')[0]);}
      });
    };
    s.hotkeys=readline.createInterface({input:process.stdin});
    s.hotkeys.on('line',handle);
    // Same commands from a file, so a driver process can act as the operator.
    const cmdFile=path.join(runPath,'operator-cmd.txt');
    s.cmdTimer=setInterval(()=>{
      if(!fs.existsSync(cmdFile)) return;
      const lines=fs.readFileSync(cmdFile,'utf8').split(/\r?\n/);
      fs.unlinkSync(cmdFile);
      lines.forEach(handle);
    },300);
  }
  const covered=(from,to,segments)=>{
    let cursor=from;
    for(const seg of [...segments].sort((a,b)=>a.from-b.from)){
      if(seg.to<cursor) continue;
      if(seg.from>cursor+1500) return false;
      cursor=Math.max(cursor,seg.to);
      if(cursor>=to) return true;
    }
    return cursor>=to;
  };
  return {
    async begin(identity) {
      s={identity,dir:path.join(runPath,identity.journey),sequence:0,actionNumber:0,dispatches:[]};
      // Keep the immutable host plan separate from the full launch payload
      // written by send(); both must use exclusive create.
      prepareCaseEvidence(s.dir,identity);
      s.remote='/data/local/tmp/d122-'+identity.run;
      await forceSetup();
      assert((await cli(['install','-r',path.join(ROOT,builds.apk.path)],{timeout:45000})).includes('Success'));
      assert.equal(await shell('pm clear '+pkg),'Success');
      const apk=(await readShell('pm path '+pkg)).replace(/^package:/,'');
      assert(/^\/data\/app\/[\w~/=.+-]+\/base\.apk$/.test(apk),'Unexpected APK location');
      assert.equal((await readShell('sha256sum '+apk)).split(/\s/)[0],builds.apk.sha256);
      await shell(`mkdir ${s.remote} && run-as ${pkg} mkdir -p ${bridge}`);
      await send('identity.json',{...identity,width:360,height:800,font_scale:2,
        apk_sha256:builds.apk.sha256,source_fingerprint:builds.inputs.sha256});
      await awaitTalkBackReady({readState:service,record:r=>log('readiness',r)});
      fs.writeFileSync(local('service-before.txt'),(await service()).services,{flag:'wx'});
      s.logs=worker(s.dir,'logcat',adb,['-s',serial,'logcat','-v','threadtime','-T','1']);
      const args=['drive','--no-pub','--driver=test_driver/day122_host_driver.dart',
        '--target=integration_test/day122_talkback_native_test.dart',
        `--use-application-binary=../${builds.apk.path}`,'-d',serial];
      s.drive=worker(s.dir,'drive','cmd.exe',['/d','/s','/c',`D:\\flutter\\bin\\flutter.bat ${args.join(' ')}`],{D122_HOST_OUTPUT:s.dir});
      s.ready=await poll(async()=>{assert(!s.drive.closed,'Flutter driver exited before READY');
        // run-as fails while the APK is still installing; that is "not ready yet", not a harness fault.
        try{return await bodyJson('ready');}catch(e){if(s.drive.closed)throw e;return null;}},120000,'App observer not ready');
      assert(s.ready.run===identity.run && s.ready.journey===identity.journey &&
        s.ready.rescue_case_id===identity.rescueId && Number.isInteger(s.ready.pid));
      save('ready',s.ready);
      const jar=s.remote+'/collector.jar';
      await cli(['push',path.join(ROOT,collector.path),jar]);
      assert.equal((await readShell('sha256sum '+jar)).split(/\s/)[0],collector.sha256);
      assert(!(await readShell('ps -A -o ARGS')).includes('Day103AccessibilityDump'),'Concurrent collector detected');
      s.captureRequested=true;
      if(operator){
        s.deadline=Infinity;
        s.operatorEvidence=[];
        s.input=worker(s.dir,'kernel-input',adb,['-s',serial,'shell','getevent','-v3','-lt','/dev/input/event2']);
        startRollers(jar);
        await confirmMouseIsTouch();
        startHotkeys();
        return;
      }
      await shell(`setsid env CLASSPATH=${jar} app_process /system/bin Day103AccessibilityDump observe --output ${s.remote}/screen.xml --expected-package ${pkg} --run-id ${identity.run} --case-id ${identity.journey} --ready-timeout-ms 5000 --observe-ms 155000 >${s.remote}/stdout.log 2>${s.remote}/stderr.log </dev/null & echo $! > ${s.remote}/pid`);
      const ready=await poll(async()=>{const rows=await events();assert(!rows.some(e=>e.stage==='FINISHED'),'Collector finished before READY');return rows.find(e=>e.stage==='READY');},9500,'Collector not ready');
      assert(ready.run_id===identity.run&&ready.case_id===identity.journey);
      s.collectorPid=ready.pid;s.collectorStart=ready.device_uptime_ms;
      s.deadline=clock()+139000;
      s.input=worker(s.dir,'kernel-input',adb,['-s',serial,'shell','getevent','-v3','-lt','/dev/input/event2']);
      s.video=worker(s.dir,'recorder',process.execPath,[path.join(ROOT,recorder),runPath,local('video'),'146']);
      await poll(()=>{assert(!s.video.closed,'Recorder exited before ready');const f=local('video/ready.json');
        return fs.existsSync(f)&&parse(fs.readFileSync(f,'utf8')).status==='STREAM_FRAME_DECODED';},14500,'Recorder ready frame absent');
    },
    async appTarget(label,key,nativeHint) {
      let nodeId;
      const labels=label?[nfc(label)]:[];
      if(key){
        const node=await query('node',{key});
        assert.equal(node.key,key);nodeId=node.node_id;
        for(const candidate of [node.label,node.tooltip,node.hint]) if(candidate) labels.push(nfc(candidate));
        if(nativeHint)labels.push(nfc(nativeHint));
        assert(labels.length>0,'Selected widget has no accessible label/hint: '+key);
      }
      const target=discoverAppTarget((await sample()).tree,[...new Set(labels)],pkg);
      if(nativeHint && target.node) assert.equal(target.node.class,'android.widget.EditText');
      return {...target,nodeId,key};
    },
    focused:currentFocus,
    swipeRight:()=>dispatch('swipe'),
    async awaitFocusAdvance(receipt) {
      const focused=await poll(async()=>{const f=await currentFocus();return f?.event.event_time>=receipt.before?f:null;},
        3500,'Right swipe did not advance accessibility focus');
      await finishAction(receipt,{accessibilityFocus:focused.event});
    },
    doubleTap:target=>dispatch('double-tap',target),
    async awaitAccessibilityAction(target,receipt) {
      const action=await poll(async()=>{
        if(target.ime){
          return (await events()).find(e=>e.stage==='EVENT' && e.run_id===s.identity.run &&
            e.case_id===s.identity.journey&&e.pid===s.collectorPid&&e.event_time>=receipt.before &&
            e.type==='TYPE_VIEW_CLICKED'&&e.package===target.package&&e.window===target.window &&
            [e.source?.text,e.source?.label].includes(target.label));
        }
        return exactEngineTap(jsonl(await bodyRead('engine-actions.jsonl')),{run:s.identity.run,journey:s.identity.journey,
          pid:s.ready.pid,target,start:receipt.wallStart,end:(await deviceClock()).wall});
      },3500,'Accessibility action not delivered: '+target.label);
      await finishAction(receipt,{action,target:target.node});
      return {...target,authority:'ACCESSIBILITY_ACTION'};
    },
    imeVisible, fieldValue,
    imeKey:label=>resolveTarget([label],true),
    awaitFieldValue:(field,value)=>poll(async()=>(await fieldValue(field))===value?value:null,2700,'Unexpected IME text outcome'),
    async enterImeKey({field,operation,char,expected}) {
      // A keyboard gesture generates the edit; the observer is a read-only
      // verifier. Choose the key by exact platform label in the IME window.
      const key=async (labels,rejectEdit)=>{
        const prior=await fieldValue(field);
        const target=await resolveTarget(labels,true);
        const receipt=await dispatch('tap',target);
        const value=await poll(async()=>{const after=await fieldValue(field);
          return after===(rejectEdit?prior:expected)?{length:[...after].length}:null;},3100,'IME key has no expected value outcome');
        await finishAction(receipt,{keyTarget:target.node,field,value,editRequired:!rejectEdit});
      };
      if(operation==='delete')return key(['Delete','Xóa'],false);
      if(char===' ')return key(['Space','Spacebar','Dấu cách'],false);
      const candidates=char==='@'?['@','At sign']:char==='!'?['!','Exclamation mark']:char==='.'?['.','Period']:[char];
      let available=exactNativeTarget((await sample()).tree,{labels:candidates,ime:true});
      if(!available && /[A-Z]/.test(char)){
        await key(['Shift','Shift key','Viết hoa'],true);
      } else if(!available && /[@!0-9]/.test(char)) {
        await key(['?123','Symbols','Numbers and symbols','Số và ký hiệu'],true);
      } else if(!available && /[a-z]/.test(char)){
        await key(['ABC','Letters','Chữ cái'],true);
      }
      available=await resolveTarget(candidates,true);
      await key([available.label],false);
    },
    async dismiss(foreground){
      if(foreground==='ime') assert(await imeVisible(),'IME not visible before Back');
      const receipt=await dispatch('back');
      if(foreground==='ime') await poll(async()=>!(await imeVisible()),4500,'Native Back did not dismiss IME');
      await finishAction(receipt,{nativeBack:true,expectedForeground:foreground,
        outcome:foreground==='ime'?'IME_HIDDEN':'REQUIRES_MOUNTED_STAGE'});
    },
    fixture:name=>query('fixture',{fixture:name}),
    async operatorStage({expected,steps,sequence,total}){
      assert(operator && s.roll,'Operator mode required');
      const fail=()=>{if(s.roll.error) throw s.roll.error;};
      for(const step of steps) if(step.kind==='fixture') await query('fixture',{fixture:step.fixture});
      const startClock=await deviceClock();
      console.log('\n'+stageInstruction({journey:s.identity.journey,stage:expected.stage,sequence,total,screen:expected.screen,steps}));
      const reply=await awaitStageReply({stage:expected.stage,timeout:STAGE_BUDGET_MS,
        fetch:()=>query('stage',{stage:expected.stage}),
        wait:async()=>{fail();await sleep(1500);},
        recordPending:r=>save('stage-'+sequence+'-first-pending',r)});
      const endClock=await deviceClock();
      const raw=await bodyRead('engine-actions.jsonl');
      const engineTaps=(raw==='PENDING'?[]:jsonl(raw)).filter(e=>e.type==='ENGINE_SEMANTICS_TAP'&&e.run===s.identity.run&&
        e.case_id===s.identity.journey&&e.pid===s.ready.pid&&e.device_wall_ms>=startClock.wall&&e.device_wall_ms<=endClock.wall);
      const rows=await allCollectorEvents();
      const pids=new Set(s.roll.collectors.map(c=>c.pid));
      const focusEvents=rows.filter(e=>e.stage==='EVENT'&&e.type==='TYPE_VIEW_ACCESSIBILITY_FOCUSED'&&
        e.run_id===s.identity.run&&e.case_id===s.identity.journey&&pids.has(e.pid)&&e.package===pkg&&
        e.event_time>=startClock.uptime&&e.event_time<=endClock.uptime);
      const touchDowns=inWindow(kernelDowns(),startClock.uptime,endClock.uptime);
      const gap=!covered(startClock.uptime,endClock.uptime,s.roll.collectors);
      const verdict=judgeOperatorStage({steps,observation:reply,engineTaps,focusEvents,touchDowns,collectorGap:gap});
      s.operatorEvidence.push({stage:expected.stage,ok:verdict.ok});
      save('operator-stage-'+sequence,{sequence,stage:expected.stage,window:{start:startClock,end:endClock},...verdict});
      save('stage-'+sequence,reply);
      try{
        fs.writeFileSync(local(`stage-${sequence}.png`),await cli(['exec-out','screencap','-p'],{readOnly:true,binary:true}),{flag:'wx'});
      }catch(e){log('warnings',{stage:expected.stage,screenshot:e.message});}
      assert(verdict.ok,'Operator stage evidence insufficient: '+verdict.reasons.join('; '));
      console.log(`    ✔ ${expected.stage} đạt (tap=${verdict.evidence.engine_taps}, chạm=${verdict.evidence.touch_contacts}, focus=${verdict.evidence.focus_events})`);
      return {observation:reply,evidence:verdict.evidence};
    },
    async awaitStage(expected,sequence){
      await poll(async()=>{const {tree}=await sample();return tree.windows.some(w=>w.type==='1'&&w.nodes[0]?.package===pkg&&w.active==='true');},
        4000,'PawMate not active at stage');
      const stage=await awaitStageReply({stage:expected.stage,fetch:()=>query('stage',{stage:expected.stage}),
        wait:()=>sleep(150),recordPending:reply=>save('stage-'+sequence+'-first-pending',reply)});
      const snap=await sample();
      fs.writeFileSync(local(`stage-${sequence}.xml`),snap.xml,{flag:'wx'});
      fs.writeFileSync(local(`stage-${sequence}.png`),await cli(['exec-out','screencap','-p'],{readOnly:true,binary:true}),{flag:'wx'});
      save('stage-'+sequence,stage);
      return stage;
    },
    async finish() {
      const errors=[];
      let collectorClosed=false,videoClosed=false,nativeContactsVerified=false;
      const retain=async(f)=>{try{await f();}catch(e){errors.push(String(e.message));}};
      if(operator){
        s.hotkeys?.close();
        clearInterval(s.cmdTimer);
        await retain(async()=>{
          if(s.roll){s.roll.stop=true;await s.roll.done;if(s.roll.error) throw s.roll.error;
            assert(s.roll.collectors.length&&s.roll.collectors.every(c=>c.closed),'Collector segments not all closed');
            collectorClosed=true;
            assert(s.roll.videos.length,'No video segments');videoClosed=true;}
        });
        await retain(async()=>{
          await stopWorker(s.input);
          save('native-contacts',{mode:'OPERATOR_KERNEL_LOG',touch_contacts:kernelDowns().length,stages:s.operatorEvidence});
          nativeContactsVerified=s.operatorEvidence.length>0;
          await cli(['pull',s.remote,local('collector')],{timeout:60000});
        });
      }
      if(!operator&&s.input)await retain(async()=>{
        await stopWorker(s.input);
        save('native-contacts',selectedDeviceContacts({
          stdout:fs.readFileSync(local('kernel-input.stdout.log'),'utf8'),
          stderr:fs.readFileSync(local('kernel-input.stderr.log'),'utf8'),
          owner:parse(fs.readFileSync(local('kernel-input-owner.json'),'utf8')),
          actions:s.dispatches,serial,node:'/dev/input/event2',
        }));
        nativeContactsVerified=true;
      });
      if(!operator)await Promise.all([
        retain(async()=>{if(s.captureRequested){
          const final=await poll(async()=>(await events()).findLast(e=>e.stage==='FINISHED'),164000,'No collector termination receipt');
          await cli(['pull',s.remote,local('collector')],{timeout:22000});
          assert(final.exit_code===0&&final.cleanup_complete&&final.pid===s.collectorPid,'Collector not closed cleanly');
          collectorClosed=true;
        }}),
        retain(async()=>{if(s.video){
          await poll(()=>s.video.closed,166000,'Recorder close timeout');
          const result=parse(fs.readFileSync(local('video/result.json'),'utf8'));
          assert(s.video.exit===0&&result.status==='DECODED_REVIEW_REQUIRED'&&result.frame_count>0,'Recorder evidence incomplete');
          videoClosed=true;
        }}),
      ]);
      await retain(async()=>{
        const a=await service();fs.writeFileSync(local('service-after.txt'),a.services,{flag:'wx'});
        assert.match(a.services,/Bound services:\{Service\[label=TalkBack[,\]]/);assert.equal(a.touch,'1');
      });
      if(s.ready&&!s.drive.closed)await retain(async()=>{
        await query('release');
        await poll(()=>s.drive.closed,22000,'App release timeout');
        assert.equal(s.drive.exit,0,'App observer exited nonzero');
      });
      const cleanupErrors=[];
      for(const w of [s.logs,s.input,s.drive,s.video]){
        try{await stopWorker(w);}catch(e){cleanupErrors.push(e.message);}
      }
      try{
        await shell('am force-stop '+pkg);
        assert(!(await readShell('ps -A -o ARGS')).includes('Day103AccessibilityDump'),'Device collector still running');
      } catch(e){cleanupErrors.push(e.message);}
      const result={cleanup:cleanupErrors.length?'FAIL':'PASS',errors,cleanupErrors,
        collectorClosed,videoClosed,nativeContactsVerified};
      save('case-terminal',result);
      return {...result,collectorClosed:collectorClosed&&!errors.length};
    },
  };
}
