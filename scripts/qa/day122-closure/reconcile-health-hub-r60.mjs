import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, ref } from '../day113/reconcile.mjs';

const day='output-evidence/ui-v033-v034-runtime/day-122';
const firstRun=`${day}/closure-20261118-r60`;
const finalCorrection=process.env.D122_R60_CORRECTION;
assert.ok(finalCorrection===undefined || ['1','2'].includes(finalCorrection));
const isCorrection=!!finalCorrection;
const run=isCorrection ? `${firstRun}-c${finalCorrection}` : firstRun;
const direct=file=>path.join(ROOT,run,file);
const raw=file=>fs.readFileSync(direct(file),'utf8');
const readRun=file=>read(`${run}/${file}.json`);
const pin=file=>ref(`${run}/${file}`);
const sha=(file)=>ref(file).sha256;
const scripts='scripts/qa/day122-closure';
const pre=getPrevious();
function getPrevious() {
  const receipt=ref(`${day}/discussion-r59-20261118.json`);
  assert.equal(receipt.sha256,'e242d1ba206389a5bdec4c553a7ac55a5523c697314b1f97224acdb3504fc902');
  assert.deepEqual(read(receipt.path).visual,{PASS:94,FAIL:7,CAPTURE_REQUIRED:12});
  return receipt;
}
const terminal=readRun('terminal');
assert.equal(terminal.run_error,null);
assert.ok(Number.isInteger(terminal.cases_complete) && terminal.cases_complete > 0 && terminal.cases_complete <= 3);
for (const key of ['log_error','stop_error','restore_error']) assert.equal(terminal.cleanup[key],undefined);
for (const key of ['settings_restored','original_gate_unchanged','original_avd_unchanged']) assert.equal(terminal.cleanup[key],true);
assert.equal(terminal.cleanup.owned_stop.decision,'PASS');
assert.equal(terminal.cleanup.owned_stop.serial_absent,true);
assert.equal(terminal.cleanup.owned_stop.ports_absent,true);
const baseline=readRun('device-baseline');
const restore=readRun('restore-readback');
assert.equal(restore.restored,true);
assert.equal(restore.consecutive_matches,2);
const last=restore.samples.slice(-2);
assert.ok(last.length === 2 && last[0].elapsed_ms < last[1].elapsed_ms && last[1].elapsed_ms < 12000);
for (const sample of last) {
  assert.deepEqual(sample.state,baseline);
  assert.deepEqual(sample.differences,[]);
}
const buildFile=`${day}/closure-20261118-r60-build/apk.json`;
const build=read(buildFile);
const source=read(`${day}/closure-20261020-r4/baseline.json`).source;
assert.equal(source.length,852);
for (const proof of [...source,build.apk,build.target,build.gate,build.source_copy,...build.fixture]) assert.deepEqual(ref(proof.path),proof);
const dispatch=readRun('dispatch');
assert.deepEqual(dispatch.apk,build.apk);
assert.deepEqual(dispatch.fixture,build.fixture);
assert.equal(dispatch.runner_sha,sha(`${scripts}/Invoke-HealthHubR60.ps1`));
assert.equal(dispatch.oracle_sha,sha(`${scripts}/HealthHubR60Oracle.ps1`));
assert.equal(dispatch.lifecycle_template_sha,sha(`${scripts}/Invoke-DiscussionR59Correction.ps1`));
assert.match(dispatch.lifecycle_sha,/^[a-f0-9]{64}$/u);
const original=[];
const edgeRun=[];
if(isCorrection) {
  const firstTerminal=ref(`${firstRun}/terminal.json`), firstDispatch=ref(`${firstRun}/dispatch.json`);
  assert.equal(firstTerminal.sha256,'eb5b5a59e92cfcddc72ec8e075f1f8f649b74b3e827108279b05bbe236a21833');
  assert.equal(firstDispatch.sha256,'c7ac2d10f1df7a43217dbfa540ba0286952ab349c1ac97ed279ef6c670ed1f03');
  const t=read(firstTerminal.path),d=read(firstDispatch.path);
  assert.equal(t.cases_complete,0);
  assert.equal(t.cleanup.settings_restored,true);
  assert.equal(t.cleanup.owned_stop.decision,'PASS');
  assert.equal(t.cleanup.owned_stop.serial_absent,true);
  assert.equal(t.cleanup.owned_stop.ports_absent,true);
  const archivedOracle=ref(`${firstRun}/HealthHubR60Oracle.original.ps1`);
  const archivedRunner=ref(`${firstRun}/Invoke-HealthHubR60.original.ps1`);
  assert.equal(archivedOracle.sha256,d.oracle_sha);
  assert.equal(archivedRunner.sha256,d.runner_sha);
  assert.deepEqual(d.apk,build.apk);
  original.push(firstTerminal,firstDispatch,archivedOracle,archivedRunner);
  for(const [vp,i] of [['360x800','02'],['390x844','03'],['430x932','03']]) {
    const id=`ANDROID-P2-13-${vp}`;
    const row=ref(`${firstRun}/${id}.json`);
    assert.equal(read(row.path).first_failure,'No proven upward movement of a shared Health Hub landmark');
    original.push(row,ref(`${firstRun}/${id}-v-${i}.xml`),ref(`${firstRun}/${id}-v-${i}.png`));
  }
}
if(finalCorrection==='2') {
  const t=ref(`${firstRun}-c1/terminal.json`),d=ref(`${firstRun}-c1/dispatch.json`);
  assert.equal(t.sha256,'78c6714c03c64df8a3108a7377c6a3e8b1ab3729aa7492a936ad9a95871f7e18');
  assert.equal(d.sha256,'bb82aaaafacccd8834a1d7ea65b4a6a01735c017edf9f6524169cb74e5a7228b');
  const end=read(t.path),first=read(d.path);
  assert.equal(end.cases_complete,0);
  assert.equal(end.cleanup.settings_restored,true);
  assert.equal(end.cleanup.owned_stop.decision,'PASS');
  assert.equal(end.cleanup.owned_stop.ports_absent,true);
  assert.equal(end.cleanup.owned_stop.serial_absent,true);
  assert.deepEqual(first.apk,build.apk);
  const oldOracle=ref(`${firstRun}-c1/HealthHubR60Oracle.original.ps1`);
  const oldRunner=ref(`${firstRun}-c1/Invoke-HealthHubR60.original.ps1`);
  assert.equal(oldOracle.sha256,first.oracle_sha);
  assert.equal(oldRunner.sha256,first.runner_sha);
  edgeRun.push(t,d,oldOracle,oldRunner,ref(`${firstRun}-c1/commands.json`));
  for(const [vp,i] of [['360x800','04'],['390x844','02'],['430x932','02']]) {
    const id=`ANDROID-P2-13-${vp}`;
    const row=ref(`${firstRun}-c1/${id}.json`);
    assert.equal(read(row.path).first_failure,`PawMate window absent at ${id}-v-${i}-h-1`);
    edgeRun.push(row,ref(`${firstRun}-c1/${id}-display.txt`),ref(`${firstRun}-c1/${id}-v-${i}-h-1.xml`));
  }
}
assert.equal(readRun('offline').accepted,true);
const installed=readRun('installed');
assert.equal(installed.api,35);
assert.equal(installed.serial,'emulator-5556');
assert.equal(installed.hash,build.apk.sha256);
assert.match(installed.device_digest,new RegExp(`^${build.apk.sha256}\\s+/.+/base\\.apk$`,'u'));
const gate=read(build.gate.path);
assert.equal(gate.decision,'BLOCKED');
assert.equal(gate.day123,'NOT_STARTED');
const queue=read(`${day}/reconciliation-20261110-visual/next-queue.json`);
const log=raw('logcat-final.txt').split(/\r?\n/u);
const commands=readRun('commands');
const reviewed=new Map(process.argv.slice(2).map(arg=>{
  const match=arg.match(/^(ANDROID-P2-13-(?:360x800|390x844|430x932)-v-\d\d(?:-h-[12])?)=([a-f0-9]{64})$/u);
  assert.ok(match,'Supply each reviewed original PNG as stage=sha256');
  return match.slice(1);
}));
assert.equal(reviewed.size,process.argv.length-2,'Duplicate review hash declaration');
assert.ok(reviewed.size > 0);
const used=new Set();
const results=[];
const unresolved=[];
const chipOrder=['Tất cả','Phòng ngừa','Dinh dưỡng','Cấp cứu'];
const required=['tools','timeline','vaccine','medication','condition','reminder_heading','reminder','knowledge',
  'first_article','prevention_article','nutrition_article','emergency'];
const y=(b)=>[b[1],b[3]];
const inside=(b,p)=>Array.isArray(b)&&b.length===4&&b.every(Number.isInteger)&&b[0]<b[2]&&b[1]<b[3]&&
  b[0]>=p[0]&&b[1]>=p[1]&&b[2]<=p[2]&&b[3]<=p[3];
for (const [w,h] of [[360,800],[390,844],[430,932]]) {
  const id=`ANDROID-P2-13-${w}x${h}`;
  const row=readRun(id);
  assert.equal(row.id,id);
  assert.deepEqual(row.dp,[w,h]);
  assert.deepEqual(row.physical,[w*3,h*3]);
  assert.equal(row.apk_sha256,build.apk.sha256);
  const prior=queue.capture_required.find(entry=>entry.id===id);
  assert.equal(prior?.static_visual,'CAPTURE_REQUIRED');
  if (row.status!=='HUB_CAPTURED_REVIEW_REQUIRED' || row.first_failure || !row.stages.every(s=>reviewed.has(s.name))) {
    unresolved.push({id,status:row.status,first_failure:row.first_failure??null,receipt:pin(id+'.json')});
    continue;
  }
  assert.deepEqual([...row.full].sort(),required.toSorted());
  assert.deepEqual(row.chips,chipOrder);
  const covers=new Set(),fullChips=new Set();
  const evidence=[];
  const axes=[];
  let previous;
  let vertical=0, horizontal=0;
  for (const [index,{name,axis}] of row.stages.entries()) {
    if(index===0) assert.equal(axis,'Initial');
    else assert.ok(['Vertical','Horizontal'].includes(axis));
    if(axis==='Vertical') vertical++,horizontal=0;
    if(axis==='Horizontal') horizontal++;
    const expected=`${id}-v-${String(vertical).padStart(2,'0')}${axis==='Horizontal'?`-h-${horizontal}`:''}`;
    assert.equal(name,expected);
    assert.ok(!used.has(name));used.add(name);
    const png=fs.readFileSync(direct(name+'.png'));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],row.physical);
    assert.equal(pin(name+'.png').sha256,reviewed.get(name));
    assert.match(raw(name+'.xml'),/<hierarchy.*package="com\.pawmate\.pawmate_mobile"/u);
    const stage=readRun(name+'-oracle');
    assert.ok(inside(stage.body,[0,stage.header[3],w*3,Math.min(...Object.values(stage.nav).map(b=>b[1]))]));
    assert.deepEqual(Object.keys(stage.nav),['Home','Vet','Health','Rescue','Profile']);
    for (const key of stage.full) {
      assert.ok(required.includes(key) && inside(stage.visible[key],stage.body) &&
        stage.visible[key][1]>stage.body[1] && stage.visible[key][3]<stage.body[3]);
      covers.add(key);
    }
    for (const label of stage.full_chips) {
      assert.ok(chipOrder.includes(label) && inside(stage.chips[label].bounds,stage.strip));
      fullChips.add(label);
    }
    const stageChips=Object.entries(stage.chips);
    assert.deepEqual(stageChips.map(([k])=>k),chipOrder.filter(key=>stage.chips[key]));
    if (previous) {
      for (const key of ['body','header','nav','strip']) assert.deepEqual(stage[key],previous[key]);
      if (axis==='Vertical') assert.ok(Object.entries(stage.visible).some(([key,b])=>previous.visible[key] &&
        (b[1]<previous.visible[key][1] || b[3]<previous.visible[key][3])));
      else {
        for (const key of ['knowledge','first_article']) assert.deepEqual(stage.visible[key],previous.visible[key]);
        const shared=stageChips.filter(([key])=>previous.chips[key]);
        assert.ok(shared.some(([key,v])=>v.bounds[0]<previous.chips[key].bounds[0] || v.bounds[2]<previous.chips[key].bounds[2]));
        for (const [key,v] of shared) {
          const p=previous.chips[key];
          assert.deepEqual(y(v.bounds),y(p.bounds));
          assert.deepEqual([v.selected,v.checked],[p.selected,p.checked]);
          assert.ok(v.bounds[0]<=p.bounds[0] && v.bounds[2]<=p.bounds[2]);
        }
      }
      axes.push(axis);
    }
    previous=stage;
    evidence.push(...['.png','.xml','-oracle.json'].map(ext=>pin(name+ext)));
  }
  assert.deepEqual([...covers].sort(),required.toSorted());
  assert.deepEqual([...fullChips].sort(),chipOrder.toSorted());
  if(row.filter_status==='SCROLLED_TO_FULL_LAST_CHIP') assert.ok(axes.includes('Horizontal'));
  else {assert.equal(row.filter_status,'FULL_WIDTH_NO_SCROLL_REQUIRED');assert.ok(!axes.includes('Horizontal'));}
  const getBoundary=(action)=>commands.findIndex(c=>c.argv?.includes(`${action}:${id}`));
  const start=getBoundary('BEGIN'),end=getBoundary('END');
  assert.ok(start>=0 && end>start);
  const input=commands.slice(start,end).filter(c=>c.argv?.[3]==='input');
  assert.equal(input.length,axes.length);
  for(const [i,step] of input.entries()){
    assert.equal(step.exit_code,0);
    const [device,gesture,...args]=step.argv.slice(4);
    assert.deepEqual([device,gesture],['touchscreen','swipe']);
    const [x0,y0,x1,y1,ms]=args.map(Number);
    assert.ok([x0,x1].every(x=>x>0&&x<w*3)&&[y0,y1].every(y=>y>0&&y<h*3)&&ms===650);
    assert.ok(axes[i]==='Horizontal' ? x1<x0 && y1===y0 : x1===x0 && y1<y0);
    if(axes[i]==='Horizontal' && finalCorrection==='2') {
      const p=row.gesture_path;
      assert.deepEqual([x0,x1],[p.from,p.to]);
      assert.ok(x0<=p.system_right-36 && x1>=p.system_left+36);
      const display=raw(id+'-display.txt');
      assert.match(display,new RegExp(`type=systemGestures frame=\\[0,0\\]\\[${p.system_left},${h*3}\\] visible=true[^\\r\\n]*sideHint=LEFT`,'u'));
      assert.match(display,new RegExp(`type=systemGestures frame=\\[${p.system_right},0\\]\\[${w*3},${h*3}\\] visible=true[^\\r\\n]*sideHint=RIGHT`,'u'));
    }
  }
  const findLog=(action)=>log.findIndex(l=>l.endsWith(`${action}:${id}`) && l.includes('D122_R60'));
  const a=findLog('BEGIN'),b=findLog('END');
  const seconds=line=>Number(line.trim().split(/\s+/u)[0]);
  assert.ok(a>=0&&b>a&&seconds(log[a])>=Number(raw(id+'-clock-start.txt'))-0.001&&
    seconds(log[b])<=Number(raw(id+'-clock-end.txt'))+0.001);
  assert.ok(!log.slice(a,b+1).some(l=>/FATAL EXCEPTION|am_anr|ANR in com\.pawmate|am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(l)));
  for(const item of prior.evidence) assert.deepEqual(ref(item.path),item);
  results.push({id,static_visual:'PASS',changed_from:'CAPTURE_REQUIRED',acceptance:'NOT_ESTABLISHED',
    filter_status:row.filter_status,diagnostics:{scope:'R60_INTERVAL_ONLY',app_pid:row.app_pid,begin:a,end:b,signals:0},
    evidence:[pin(id+'.json'),pin(id+'-display.txt'),...evidence],historical_endpoint_evidence:prior.evidence});
}
assert.equal(used.size,reviewed.size,'Unknown or incomplete reviewed checkpoints');
assert.ok(results.length>0);
const visual={PASS:94+results.length,FAIL:7,CAPTURE_REQUIRED:12-results.length};
const doc={status:'PARTIAL_NOT_DAY122_ACCEPTANCE',decision:gate.decision,day123:gate.day123,recorded_at:new Date().toISOString(),
  total_visual:113,visual,results,unresolved,source_count:source.length,previous:pre,build:ref(buildFile),
  first_run:isCorrection ? {verdict:'TEST_DEFECT',evidence:original} : null,
  edge_run:finalCorrection==='2' ? {verdict:'TEST_DEFECT',evidence:edgeRun} : null,
  evidence:['dispatch.json','installed.json','commands.json','terminal.json','restore-readback.json','logcat-final.txt'].map(pin)};
const out=path.join(ROOT,day,'health-hub-r60-20261118.json');
fs.writeFileSync(out,`${JSON.stringify(doc,null,2)}\n`,{flag:'wx'});
console.log(JSON.stringify({visual,accepted:results.map(row=>row.id),unresolved:unresolved.length}));
