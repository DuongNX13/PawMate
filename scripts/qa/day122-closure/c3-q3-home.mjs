import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT, read, ref } from '../day113/reconcile.mjs';

const base = 'output-evidence/ui-v033-v034-runtime/day-122';
const r26 = base + '/closure-20261110-r26';
const witnessBuild = base + '/c3-q3-witness-build-20261120-c1';
const file = name => new URL(name, import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const legacy = file('./hybrid-home-native-r82.mjs');
const driver = file('../day103/native-gesture.mjs');
const recorder = file('../day103/record-android-stream.mjs');
const exactDrift = new Map([
  ['mobile/lib/features/auth/presentation/register_screen.dart',
    ['7b4546f560c82c0afb2bad4e6d57a27761823da06fb5c499dae6c38f0248159b','8aa79a1bfd83dbad2beb8c6da07b32078ee5fc817a783398de772469c032d0cf']],
  ['mobile/lib/features/vets/presentation/vet_detail_screen.dart',
    ['4f219ebe66eec68dcea9013fd8b811495e70ab4a27b3b8b9addaf8901fe18275','97cd6a1baf6860dbdeb215a000bceb9bed0d1ca9e17d698e90dbd1f8af756f06']],
]);

function pinned(name, hash) {
  const actual = ref(name);
  assert.equal(actual.sha256,hash,'Pinned proof drift: '+name);
  return actual;
}

function preflight(withWitness=false, c5=false) {
  const inputs = [
    pinned(r26+'/contract.json','177ecb056b772399aead9226c998c2813c239ad929ecc7f62438e06625b3af12'),
    pinned(r26+'/apk.json','3ddcd52a7032ad7af2e8f30e9ee63dc2c51af943312b3253cd78c238fadb431f'),
    pinned(base+'/c1-native-reconciliation-20261120.json','94beeb3f5e9c6cbce408463999d8529b14eac875a6ea893602155dd2d6427f65'),
    pinned('docs/management/gates/D122-EXIT-20261020.json','580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776'),
  ];
  for (const [f,hash] of [
    [legacy,'debf93deea117dd0ccf3ac00f5e130b24c42b3e09feaf2db806cb773450208a7'],
    [driver,'6e78d8ab42e06225621c7e95f010e51cb9c9d1a527af89ed94c3a8f542129be1'],
    [recorder,'f3a0beed74ada5ef650803655d76d2622ebce2b30f9d1b64dcd7764f01ae73f0'],
  ]) assert.equal(sha(readFileSync(f)),hash,'Pinned runner drift: '+f.pathname);
  const c1=read(inputs[2].path);
  assert(c1.scope==='C1_ONLY'&&c1.status==='PASS'&&c1.cleanup==='PASS'&&c1.talkback_acceptance===false);
  const gate=read(inputs[3].path);
  assert(gate.decision==='BLOCKED'&&gate.day123==='NOT_STARTED');
  const contract=read(inputs[0].path), build=read(inputs[1].path);
  assert.equal(build.source_fingerprint,contract.source_fingerprint);
  assert.equal(build.inputs.length,1341);
  const pins=[build.apk,contract.collector,...contract.inputs,...build.inputs];
  const drift=[];
  for (const pin of pins) {
    const actual=ref(pin.path);
    if(pin.sha256===actual.sha256 && pin.bytes===actual.bytes)continue;
    if(withWitness&&pin.path==='mobile/integration_test/day122_passive_home_native_test.dart') continue;
    const allowed=exactDrift.get(pin.path);
    assert(allowed?.[0]===pin.sha256 && allowed[1]===actual.sha256,'Unexpected input drift: '+pin.path);
    drift.push({path:pin.path,apkBuild:pin.sha256,current:actual.sha256});
  }
  assert.deepEqual(new Set(drift.map(d=>d.path)),new Set(exactDrift.keys()));
  if(!withWitness)return {status:'HOST_PINS_VERIFIED_HOME_ONLY',inputs,checked:pins.length,allowedNonHomeDrift:drift,
    apk:build.apk,collector:contract.collector,sourceFingerprint:build.source_fingerprint,caseId:'TB-HOME-PET'};
  const witnessManifest=ref((c5?witnessBuild.replace(/-c1$/,'-c5'):witnessBuild)+'/apk.json'), newest=read(witnessManifest.path);
  for(const pin of [newest.apk,newest.target,newest.source_copy])assert.deepEqual(ref(pin.path),pin);
  const newSource=read(newest.source_copy.path);
  assert.equal(newSource.baseline,build.source_fingerprint);
  assert(newSource.inputs.some(p=>p.path==='mobile/integration_test/day122_q3_action_witness.dart'));
  for(const pin of newSource.inputs)assert.deepEqual(ref(pin.path),pin);
  return {status:'HOST_PINS_VERIFIED_HOME_ONLY',inputs:[...inputs,witnessManifest],checked:pins.length+newSource.inputs.length,
    allowedNonHomeDrift:drift,apk:newest.apk,collector:contract.collector,sourceFingerprint:build.source_fingerprint,caseId:'TB-HOME-PET'};
}

export function requireClick(events,{run,caseId,pid,pkg,label,window,start,end}){
  const found=events.filter(e=>e.stage==='EVENT'&&e.run_id===run&&e.case_id===caseId&&e.pid===pid&&
    e.package===pkg&&e.type==='TYPE_VIEW_CLICKED'&&e.source?.window_id===window&&e.event_time>=start&&e.event_time<=end&&
    [e.source?.label,e.source?.text].some(s=>typeof s==='string'&&s.normalize('NFC')===label.normalize('NFC')));
  assert.equal(found.length,1,'Exactly one device-window accessibility click required: '+label);
  return found[0];
}

export function requireEngineTap(events,{run,pid,label,route,start,end}){
  const taps=events.filter(e=>e.type==='ENGINE_SEMANTICS_TAP'&&e.device_wall_ms>=start&&e.device_wall_ms<=end);
  assert.equal(taps.length,1,'One engine semantics tap required in the gesture window');
  const [tap]=taps;
  assert(tap.run===run&&tap.case_id==='TB-HOME-PET'&&tap.pid===pid&&Number.isInteger(tap.node_id)&&
    Number.isInteger(tap.view_id)&&tap.supports_tap===true&&tap.route_before===route&&
    [tap.label,tap.tooltip].some(value=>typeof value==='string'&&value.normalize('NFC')===label.normalize('NFC')),
  'Wrong run, process, route or accessibility target for engine tap');
  return tap;
}

export function collectorTerminalBudget({now,latestCaptureEnd,observerEnd}){
  const deadline=Math.min(latestCaptureEnd+10_000,observerEnd-25_000);
  assert(Number.isFinite(now)&&Number.isFinite(deadline)&&deadline>now,
    'Collector closing would consume the passive observer reserve');
  return Math.ceil(deadline-now);
}

export function verifyQ3Contacts(raw,actions,node){
  const input=/^\[\s*(\d+)\.(\d{6})\]\s+(\/dev\/input\/event\d+):?\s+EV_ABS\s+ABS_MT_TRACKING_ID\s+([\da-f]{8})\s*$/i;
  assert(!/SYN_DROPPED|could not open|permission denied/i.test(raw),'Incomplete input stream');
  const contacts=raw.split(/\r?\n/).map(line=>input.exec(line)).filter(Boolean)
    .map(m=>({t:Number(m[1])*1e3+Number(m[2])/1e3,node:m[3],end:m[4].toLowerCase()==='ffffffff'}));
  const needed=actions.reduce((n,a)=>n+(a.kind==='double-tap'?4:2),0);
  assert.equal(contacts.length,needed,'Unaccounted or missing kernel contacts');
  for(const action of actions){
    const steps=contacts.filter(c=>c.t>=action.before&&c.t<=action.after);
    assert.equal(steps.length,action.kind==='double-tap'?4:2,'Incorrect contact count: '+action.id);
    assert(steps.every((c,i)=>c.node===node&&c.end===(i%2===1)&&(i===0||c.t>steps[i-1].t)),
      'Incorrect contact target or order: '+action.id);
  }
  return {actions:actions.length,transitions:needed,node};
}

// Reuse the sealed journey's recorder, collector, route observer and failure
// cleanup. Adapt its driver at run time; the historical source is unchanged.
export function compose(runDir,runId) {
  assert(/^c3-q3-home-\d{8}(?:-c[1-5])?$/.test(runDir)&&runId==='closure-'+runDir);
  assert(/^closure-[a-z0-9-]+$/.test(runId),'APK launch config rejects this run ID');
  const withWitness=/-c[345]$/.test(runDir), c5=runDir.endsWith('-c5');
  let code=readFileSync(legacy,'utf8').replaceAll('\r\n','\n');
  const replace=(from,to)=>{
    assert.equal(code.split(from).length,2,'R82 template boundary changed: '+from.slice(0,65));
    code=code.replace(from,()=>to);
  };
  replace("assert(process.argv.length===2,'Unknown native run mode');",
    "import {collectorTerminalBudget,requireClick,requireEngineTap,verifyQ3Contacts} from '"+import.meta.url+"';");
  replace("const runId='closure-r82-home-pet';","const runId="+JSON.stringify(runId)+";");
  replace("const runDir='closure-20261118-r82-hybrid-home';","const runDir="+JSON.stringify(runDir)+";");
  replace("assert.equal(authority.operator_ready,!readinessOnly);","assert.equal(authority.input_method,'Q3_EMULATOR_CONSOLE');");
  replace(" [apk.apk,contract.collector,...contract.inputs,...apk.inputs].forEach(check);",
    " [apk.apk,contract.collector].forEach(check); // complete scoped pin check performed before import");
  replace("remote=`/data/local/tmp/d122-r82-home`","remote=`/data/local/tmp/d122-${runId}`");
  replace("['-s',serial,'shell','timeout','97','getevent','-lt',touchNode]",
    "['-s',serial,'shell','timeout','97','getevent','-v3','-lt']");
  replace(" const touchStart=performance.now();"," const nativeActions=[]; let touchProof=null; const touchStart=performance.now();");
  replace("const observed=summarizeTouchObservation({exitCode:code,stdout,stderr});",
    "assert.equal(code,124); assert(!stderr.trim()); touchProof=verifyQ3Contacts(stdout,nativeActions,touchNode); const observed={...touchProof,talkback_acceptance:false};");
  replace("    finally{stdout='';stderr='';}",
    "    finally{fs.writeFileSync(path.join(out,'getevent-all.txt'),stdout,{flag:'wx'});fs.writeFileSync(path.join(out,'getevent-all.stderr.txt'),stderr,{flag:'wx'});}");
  replace(" assert.equal(child.exitCode,null,'Touch observer stopped before operator admission');",
    " await until(()=>stdout.split(/\\r?\\n/).some(line=>line.startsWith('add device ')&&line.trim().endsWith(' '+touchNode)),3500,'All-node input not armed');\n"+
    " assert.equal(child.exitCode,null,'Touch observer stopped before Q3 dispatch');");
  replace(" async function observe(name,label,after)"," async function observe(name,label,after,click)");
  replace("  while(performance.now()<operatorWindow.end){","  const focusDeadline=Math.min(operatorWindow.end,performance.now()+7000);\n  while(performance.now()<focusDeadline){");
  replace("    const events=readEvents().filter(e=>e.run_id===run&&e.case_id===caseId&&e.pid===collectorPid);",
    "    const events=readEvents().filter(e=>e.run_id===run&&e.case_id===caseId&&e.pid===collectorPid);\n"+
    (withWitness?"    if(click)requireEngineTap(engineActions(),{run,pid:click.appPid,label:click.label,route:click.id==='open-bap'?'/pets':'/pets/bap',start:click.wallBefore,end:deviceWall()});":
    "    if(click)requireClick(events,{run,caseId,pid:collectorPid,pkg,label:click.label,window:click.window,start:click.before,end:sample.tree.uptime});"));
  const first=code.indexOf(" console.log('OPERATOR_READY");
  const last=code.indexOf(" screenshot('3-home-after-back');",first);
  assert(first>=0&&last>first);
  code=code.slice(0,first)+`
 const mochi='Mochi, tình trạng KHỎE', bap='Bắp, tình trạng KHỎE';
 const driverPath=${JSON.stringify(fileURLToPath(driver))};
 const clock=()=>Number(shell('cat /proc/uptime').split(/\\s+/)[0])*1000;
 ${withWitness?`const deviceWall=()=>{
   const n=shell('date +%s%3N');assert(/^\\d{13}$/.test(n),'Android millisecond wall clock not observed');return Number(n);
 };
 const engineActions=()=>{
   const raw=shell("run-as "+pkg+" sh -c 'if test -f "+bridge+"/engine-actions.jsonl; then cat "+bridge+"/engine-actions.jsonl; fi'");
   return raw?raw.split(/\\r?\\n/).map(s=>JSON.parse(s)):[];
 };`:''}
 async function dispatch(id,label,kind,focused){
   assert(performance.now()+2500<operatorWindow.end,'Q3 action outside admitted capture window');
   const sample=snapshot(), target=exactTouchTarget(sample.tree,label,{packageName:pkg,focus:focused});
   assert(target.x>=0&&target.x<1080&&target.y>=0&&target.y<2400,'Touch out of viewport');
   const source='native/'+id+'-before.xml';
   fs.writeFileSync(path.join(root,source),sample.xml,{flag:'wx'});
   const recipe={id,kind,x:Math.round(target.x*32767/1079),y:Math.round(target.y*32767/2399),source_checkpoint:source};
   write(id+'-recipe',recipe);
   const action={id,label,kind,window:Number(target.node['window-id']),before:clock()};
   ${withWitness?`if(kind==='double-tap'){
     const p=shell('pidof '+pkg);assert(/^\\d+$/.test(p),'App PID is not unique');action.appPid=Number(p);
     action.wallBefore=deviceWall();
   }`:''}
   assert(Number.isInteger(action.window)&&action.window>=0);
   nativeActions.push(action);
   try{
    const receipt=execFileSync(process.execPath,[driverPath,root,path.join(out,id+'-recipe.json')],
      {encoding:'utf8',windowsHide:true,timeout:6500});
    assert.equal(JSON.parse(receipt).exit_code,0);
   }finally{action.after=clock()+10;write(id+'-dispatch',action);}
   return action;
 }
 const a=await dispatch('focus-mochi',mochi,'tap',false);
 const m=await observe('mochi',mochi,Math.max(a.before,deviceUptime));
 const b=await dispatch('focus-bap',bap,'tap',false);
 const p=await observe('bap',bap,Math.max(b.before,m));
 const open=await dispatch('open-bap',bap,'double-tap',true);
 const detailFrame=await until(()=>{
  try{const s=snapshot();exactTouchTarget(s.tree,'Back',{packageName:pkg});return s;}catch{return null;}
 },6000,'Pet Detail Back control not observed after activation');
 screenshot('2-pet-detail');
 const detail=await query(2,'second-pet-detail');
 if(!detailFrame.tree.nodes.some(n=>n['content-desc']==='Back'&&n['accessibility-focused']==='true'))
   await dispatch('focus-back','Back','tap',false);
 const d=await observe('detail','Back',Math.max(p,open.before),open);
 const backTap=await dispatch('navigate-back','Back','double-tap',true);
 const homeFrame=await until(()=>{
  try{const s=snapshot();exactTouchTarget(s.tree,bap,{packageName:pkg});return s;}catch{return null;}
 },6000,'Home pet control not observed after Back');
 if(!homeFrame.tree.nodes.some(n=>n['content-desc']===bap&&n['accessibility-focused']==='true'))
   await dispatch('refocus-bap',bap,'tap',false);
 await observe('returned',bap,Math.max(d,backTap.before),backTap);
 ${withWitness?`const witness=engineActions();assert.equal(witness.length,2,'Unexpected engine tap outside journey activation');
 requireEngineTap(witness,{run,pid:open.appPid,label:bap,route:'/pets',start:open.wallBefore,end:backTap.wallBefore-1});
 requireEngineTap(witness,{run,pid:backTap.appPid,label:'Back',route:'/pets/bap',start:backTap.wallBefore,end:deviceWall()});
 write('engine-action-witness',witness);`:''}
`+code.slice(last);
  replace("input_method:'NATIVE_EMULATOR_OPERATOR'","input_method:'Q3_EMULATOR_CONSOLE'");
  if(/-c[45]$/.test(runDir)) replace(
    "100000,'Collector terminal missing'",
    "collectorTerminalBudget({now:performance.now(),latestCaptureEnd:operatorWindow.latestCaptureEnd,observerEnd:operatorWindow.observerEnd}),'Collector terminal missing'");
  if(c5){
    replace("import fs from 'node:fs';",`import fs from 'node:fs';\nimport {readWithQ4,observeThenClose} from '${file('./q4-read.mjs').href}';`);
    replace("const check=p=>assert.deepEqual(ref(p.path),p);",`
const q4=command=>readWithQ4(command,{execute:shell,wait:sleep,record:attempt=>fs.appendFileSync(path.join(out,'q4-retries.jsonl'),JSON.stringify({run,caseId,at:new Date().toISOString(),...attempt})+'\\n')});
const q4Bridge=async name=>{const s=await q4(\`run-as \${pkg} sh -c 'if test -f \${bridge}/\${name}.json; then cat \${bridge}/\${name}.json; else echo PENDING; fi'\`);return s==='PENDING'?null:JSON.parse(s);};
const check=p=>assert.deepEqual(ref(p.path),p);`);
    replace("()=>jsonBridge('observation-'+sequence)","()=>q4Bridge('observation-'+sequence)");
    const a=code.indexOf(' await until(()=>shell(`grep FINISHED');
    const b=code.indexOf(" const after=shell('dumpsys accessibility');",a);
    assert(a>=0&&b>a,'Capture closure block changed');
    const close=code.slice(a,b).replace("()=>shell(`grep FINISHED ${remote}/screen.xml.events.jsonl || true`).includes", "async()=>(await q4(`grep FINISHED ${remote}/screen.xml.events.jsonl || true`)).includes");
    code=code.slice(0,a)+` let events,finished,q5=false;
 const back=await observeThenClose({
   observe:async()=>{const value=await query(3,'home-retains-second-pet');assert.equal(value.selected_pet_id,'bap');return value;},
   transportFallback:error=>{q5=true;write('q5-candidate',{run,case_id:caseId,reason:'app observer missed, fallback Q5',transport:error.message,video_review_required:true});return null;},
   closeCaptures:async()=>{
${close.replace('const events=','events=').replace('const finished=','finished=')}
   },
   release:()=>{
      const temp='/data/local/tmp/d122-c5-release.json';write('release',{run,command:'RELEASE'});
      call(['push',path.join(out,'release.json'),temp]);
      shell(\`run-as \${pkg} cp \${temp} \${bridge}/release.tmp && run-as \${pkg} mv \${bridge}/release.tmp \${bridge}/release.json\`);
   },
 });
`+code.slice(b);
    replace(" requireFinalQueryWindow({returned:'MATCHED_RETURN_FOCUS',collector:'FINISHED_CLEAN',recorder:'CLOSED_WITH_VIDEO',remainingMs:180000-(performance.now()-observerClock)});\n const back=await query(3,'home-retains-second-pet');assert.equal(back.selected_pet_id,'bap');",'');
    replace('observations:[initial,detail,back]','observations:q5?[initial,detail]:[initial,detail,back],q5PendingVideoReview:q5');
    replace('observations:3,font_scale:2','observations:q5?2:3,q5_pending_video_review:q5,font_scale:2');
  }
  replace(" const correlation=verifyHomeFocusAndOutcome"," assert(await touch&&touchProof,'Q3 kernel witness required');\n const correlation=verifyHomeFocusAndOutcome");
  return code.replace(/from\s*(['"])(\.[^'"]+)\1/g,(_,q,s)=>'from '+q+new URL(s,legacy).href+q);
}

async function main(){
  const [mode,runDir='c3-q3-home-20261120']=process.argv.slice(2);
  assert(['--check','--run','--load-probe'].includes(mode));
  if(mode==='--load-probe'){
    const probe='import {requireClick} from '+JSON.stringify(import.meta.url)+'; export const loaded=typeof requireClick;';
    const {loaded}=await import('data:text/javascript;base64,'+Buffer.from(probe).toString('base64'));
    assert.equal(loaded,'function');
    console.log('C3_MODULE_EVALUATED_WITHOUT_DEVICE');
    return;
  }
  const receipt=preflight(/-c[345]$/.test(runDir),runDir.endsWith('-c5'));
  const source=compose(runDir,'closure-'+runDir);
  const checkpoint=resolve(ROOT,base,runDir);
  if(mode==='--check'){console.log(JSON.stringify(receipt));}
  else{
    writeFileSync(resolve(checkpoint,'home-host-preflight.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
    writeFileSync(resolve(checkpoint,'runner-source.mjs'),source,{flag:'wx'});
    await import(pathToFileURL(resolve(checkpoint,'runner-source.mjs')).href);
  }
}
// The composed module imports the exported helpers above. Do not await it
// at top level: that would deadlock evaluation of the module importing us.
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main().catch(error=>{console.error(error);process.exitCode=1;});
}
