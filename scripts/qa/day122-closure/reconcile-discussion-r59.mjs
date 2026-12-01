import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const first = `${day}/closure-20261118-r59`;
const build = `${first}-build-c1`;
const correction = process.env.D122_R59_CORRECTION === '1';
const run = correction ? first+'-c1' : first;
const runner = correction ? 'Invoke-DiscussionR59Correction.ps1' : 'Invoke-DiscussionR59.ps1';
const raw = file => fs.readFileSync(path.join(ROOT, run, file), 'utf8');
const pin = file => ref(`${run}/${file}`);
const rd = file => read(`${run}/${file}.json`);
const terminal = rd('terminal');
const cleanup = terminal.cleanup;
assert.equal(terminal.run_error, null);
assert.ok(Number.isInteger(terminal.cases_complete) && terminal.cases_complete > 0 && terminal.cases_complete <= 3);
for (const key of ['log_error','stop_error','restore_error']) assert.equal(cleanup[key], undefined);
assert.equal(cleanup.settings_restored, true);
assert.equal(cleanup.owned_stop.decision, 'PASS');
assert.equal(cleanup.owned_stop.serial_absent, true);
assert.equal(cleanup.owned_stop.ports_absent, true);
assert.equal(cleanup.original_avd_unchanged, true);
assert.equal(cleanup.original_gate_unchanged, true);
const baseline = rd('device-baseline');
const restore = rd('restore-readback');
assert.equal(restore.restored, true);
assert.equal(restore.consecutive_matches, 2);
const tail = restore.samples.slice(-2);
assert.equal(tail.length, 2);
assert.ok(tail[0].elapsed_ms < tail[1].elapsed_ms && tail[1].elapsed_ms < 12000);
for (const sample of tail) {
  assert.deepEqual(sample.differences, []);
  assert.deepEqual(sample.state, baseline);
}
const apk = read(`${build}/apk.json`);
for (const item of [apk.target, apk.apk, ...apk.fixture, apk.gate, apk.source_copy]) {
  assert.deepEqual(ref(item.path), item);
}
const dispatch = rd('dispatch');
assert.deepEqual(dispatch.apk, apk.apk);
assert.deepEqual(dispatch.fixture, apk.fixture);
assert.equal(dispatch.runner_sha, ref('scripts/qa/day122-closure/'+runner).sha256);
assert.equal(dispatch.oracle_sha,ref('scripts/qa/day122-closure/DiscussionContinuityOracle.ps1').sha256);
assert.equal(rd('offline').accepted, true);
assert.equal(rd('installed').hash, apk.apk.sha256);
assert.match(rd('installed').device_digest, new RegExp(`^${apk.apk.sha256}\\s+.*base\\.apk$`));
const source = read(`${day}/closure-20261020-r4/baseline.json`).source;
assert.equal(source.length, 852);
for (const item of source) assert.deepEqual(ref(item.path), item);
const gate = read(apk.gate.path);
assert.equal(gate.decision, 'BLOCKED');
assert.equal(gate.day123, 'NOT_STARTED');

const queue = read(`${day}/reconciliation-20261110-visual/next-queue.json`);
assert.equal(queue.failed.length, 7);
assert.equal(queue.capture_required.length, 28);
const log = raw('logcat-final.txt').split(/\r?\n/u);
const commands = rd('commands');
const predecessor = day+'/rescue-detail-r58-20261118.json';
const prior = read(predecessor);
assert.deepEqual(prior.visual,{PASS:91,FAIL:7,CAPTURE_REQUIRED:15});
assert.equal(ref(predecessor).sha256,'1470e51db96d542ee7ae140f67e5ede7e86abe01d241cf3f57a5d68b73232f4a');
const seen = new Set(['vet-detail-r55','horizontal-r56','rescue-chat-r57','rescue-detail-r58']
  .flatMap(name=>read(`${day}/${name}-20261118.json`).results.map(row=>row.id)));
assert.equal(seen.size,13);
const sequence = ['0','1','10','11','2','3','4','5','6','7','8','9'];
const viewports = [[360,800],[390,844],[430,932]];
const reviewed=process.argv.slice(2);
assert.ok(reviewed.length>0,'Supply each visually reviewed frame as checkpoint=sha256');
const pins=new Map(reviewed.map(arg=>arg.split('=')));
assert.equal(pins.size,reviewed.length);
const consumed=new Set();
const results=[];
const unresolved=[];
const firstEvidence=[];
if(correction){
  const before=read(first+'/terminal.json');
  const firstDispatch=read(first+'/dispatch.json');
  const originalOracle=ref(day+'/discussion-oracle-r59-original-20261118.ps1');
  assert.equal(before.run_error,null);
  assert.equal(before.cases_complete,0);
  assert.equal(before.cleanup.settings_restored,true);
  assert.equal(before.cleanup.owned_stop.decision,'PASS');
  assert.equal(before.cleanup.owned_stop.serial_absent,true);
  assert.equal(before.cleanup.owned_stop.ports_absent,true);
  assert.equal(before.cleanup.original_avd_unchanged,true);
  assert.equal(before.cleanup.original_gate_unchanged,true);
  assert.equal(firstDispatch.oracle_sha,originalOracle.sha256);
  assert.equal(firstDispatch.runner_sha,ref('scripts/qa/day122-closure/Invoke-DiscussionR59.ps1').sha256);
  assert.deepEqual(firstDispatch.apk,apk.apk);
  assert.equal(read(first+'/installed.json').hash,apk.apk.sha256);
  const firstCommands=read(first+'/commands.json');
  assert.equal(firstCommands.some(cmd=>cmd.argv?.[3]==='input'),false);
  firstEvidence.push(originalOracle,...['terminal.json','dispatch.json','commands.json','restore-readback.json'].map(file=>ref(first+'/'+file)));
}
const inside=(item,box,strictY=false)=>
  Array.isArray(item)&&item.length===4&&item.every(Number.isInteger)&&
  item[0]>=box[0]&&item[2]<=box[2]&&item[2]>item[0]&&item[3]>item[1]&&
  (strictY?item[1]>box[1]&&item[3]<box[3]:item[1]>=box[1]&&item[3]<=box[3]);
const ms=line=>Number(line.trim().split(/\s+/u)[0]);
for(const [dpw,dph] of viewports){
  const id=`ANDROID-P2-08-${dpw}x${dph}`;
  const row=rd(id);
  const w=dpw*3,h=dph*3;
  assert.equal(row.id,id);
  assert.deepEqual(row.dp,[dpw,dph]);
  assert.deepEqual(row.physical,[w,h]);
  assert.equal(row.apk_sha256,apk.apk.sha256);
  const previous=queue.capture_required.find(row=>row.id===id);
  assert.equal(previous?.static_visual,'CAPTURE_REQUIRED');
  assert.ok(!seen.has(id));
  if(correction){
    const firstRow=read(first+'/'+id+'.json');
    assert.equal(firstRow.first_failure,'Expected one comment composer field; got 2');
    assert.deepEqual(firstRow.stages,[id+'-stage-00']);
    firstEvidence.push(...['.json','-stage-00.xml','-stage-00.png'].map(ext=>ref(first+'/'+id+ext)));
  }
  if(!row.stages.length||!row.stages.every(stage=>pins.has(stage))){
    unresolved.push({id,status:row.status,first_failure:row.first_failure??null,receipt:pin(id+'.json')});
    continue;
  }
  assert.equal(row.status,'DISCUSSION_CAPTURED_REVIEW_REQUIRED');
  assert.equal(row.first_failure,undefined);
  assert.ok(row.stages.length>1&&row.stages.length<=17);
  assert.deepEqual(row.full_comments.map(String),sequence);
  const evidence=[];
  const complete=new Set();
  let priorStage=null;
  const display=raw(id+'-display.txt');
  const nav=new Set([...display.matchAll(new RegExp(`type=navigationBars frame=\\[0,(\\d+)\\]\\[${w},${h}\\] visible=true`,'gu'))].map(match=>Number(match[1])));
  assert.equal(nav.size,1);
  const navTop=[...nav][0];
  assert.ok(navTop<h);
  for(let i=0;i<row.stages.length;i++){
    const stageName=row.stages[i];
    assert.equal(stageName,`${id}-stage-${String(i).padStart(2,'0')}`);
    const png=fs.readFileSync(path.join(ROOT,run,stageName+'.png'));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
    assert.equal(pins.get(stageName),pin(stageName+'.png').sha256,'Original reviewed frame changed');
    assert.ok(!consumed.has(stageName));consumed.add(stageName);
    const xml=raw(stageName+'.xml');
    assert.match(xml,/<hierarchy.+package="com\.pawmate\.pawmate_mobile"/u);
    const stage=rd(stageName+'-oracle');
    assert.ok(stage.first>=0&&stage.first<=stage.last&&stage.last<sequence.length);
    const box=stage.body;
    assert.ok(inside(box,[0,0,w,navTop])&&stage.fixed.title[3]<box[1]);
    for(const key of ['field','image','video','send']){
      assert.ok(inside(stage.fixed[key],[0,box[3],w,navTop]));
    }
    const visible=sequence.slice(stage.first,stage.last+1);
    assert.deepEqual(Object.keys(stage.visible).sort(),visible.toSorted());
    for(const key of visible) assert.ok(inside(stage.visible[key],box));
    const full=Object.keys(stage.full);
    for(const key of full){
      const {card,menu,reply}=stage.full[key];
      assert.deepEqual(card,stage.visible[key]);
      assert.ok(inside(card,box,true)&&inside(menu,card)&&inside(reply,card)&&menu[3]<=reply[1]);
      complete.add(key);
    }
    if(priorStage){
      assert.deepEqual(stage.fixed,priorStage.fixed);
      assert.deepEqual(stage.body,priorStage.body);
      assert.ok(stage.first>=priorStage.first&&stage.last>=priorStage.last&&stage.first<=priorStage.last);
      assert.ok(visible.some(key=>priorStage.visible[key]&&
        (stage.visible[key][1]<priorStage.visible[key][1]||stage.visible[key][3]<priorStage.visible[key][3])));
    }else{
      assert.equal(stage.first,0);
      assert.ok(full.includes('0'));
    }
    if(i===row.stages.length-1){assert.equal(stage.last,11);assert.ok(full.includes('9'));}
    priorStage=stage;
    evidence.push(...['.png','.xml','-oracle.json'].map(ext=>pin(stageName+ext)));
  }
  assert.deepEqual([...complete].sort(),sequence.toSorted());
  for(const item of previous.evidence) assert.deepEqual(ref(item.path),item);
  const begin=log.findIndex(l=>l.endsWith('BEGIN:'+id)&&l.includes('D122_R59'));
  const end=log.findIndex(l=>l.endsWith('END:'+id)&&l.includes('D122_R59'));
  assert.ok(begin>=0&&end>begin);
  assert.ok(ms(log[begin])>=Number(raw(id+'-clock-start.txt'))-0.001&&
    ms(log[end])<=Number(raw(id+'-clock-end.txt'))+0.001);
  const signals=log.slice(begin,end+1).filter(l=>/FATAL EXCEPTION|am_anr|ANR in com\.pawmate|am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(l));
  assert.equal(signals.length,0);
  const hostBegin=commands.findIndex(row=>row.argv?.includes('BEGIN:'+id));
  const hostEnd=commands.findIndex(row=>row.argv?.includes('END:'+id));
  assert.ok(hostBegin>=0&&hostEnd>hostBegin);
  const inputs=commands.slice(hostBegin,hostEnd).filter(row=>row.argv?.[3]==='input');
  assert.equal(inputs.length,row.stages.length-1);
  for(const input of inputs){
    const [device,gesture,...rest]=input.argv.slice(4);
    assert.equal(device,'touchscreen');assert.equal(gesture,'swipe');
    const [x0,y0,x1,y1,duration]=rest.map(Number);
    assert.ok(x0===x1&&x0>0&&x0<w&&y0>y1&&
      y0<priorStage.body[3]&&y1>priorStage.body[1]&&duration===600);
    assert.equal(input.exit_code,0);
  }
  results.push({
    id,static_visual:'PASS',changed_from:'CAPTURE_REQUIRED',full_comments:sequence,
    review:'Consecutive overlapping checkpoints with all 12 complete comments, reply/menu and an untouched fixed composer.',
    acceptance:'NOT_ESTABLISHED',talkback_proof:false,
    diagnostics:{scope:'R59_DISCUSSION_CAPTURE_ONLY',app_pid:row.app_pid,begin,end,signals:signals.length},
    evidence:[pin(id+'.json'),pin(id+'-display.txt'),...evidence],
    historical_endpoint_evidence:previous.evidence,
  });
}
assert.equal(consumed.size,pins.size,'Review input has unknown or incomplete case checkpoints');
const result={
  status:'PARTIAL_NOT_DAY122_ACCEPTANCE',recorded_at:new Date().toISOString(),
  decision:gate.decision,day123:gate.day123,total_visual:113,
  visual:{PASS:91+results.length,FAIL:7,CAPTURE_REQUIRED:15-results.length},
  results,unresolved,prior_receipt:ref(predecessor),build:ref(build+'/apk.json'),source_count:source.length,gate:apk.gate,
  first_build_failure:ref(first+'-build/analyze.stdout.log'),
  first_device_run:correction?{verdict:'TEST_DEFECT',evidence:firstEvidence}:null,
  cleanup:correction?'PASS_R59_AND_R59_C1_ONLY':'PASS_R59_ONLY',
  evidence:['dispatch.json','installed.json','commands.json','terminal.json','restore-readback.json','logcat-final.txt'].map(pin),
};
fs.writeFileSync(path.join(ROOT,day,'discussion-r59-20261118.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({visual:result.visual,new_pass:results.length,unresolved:unresolved.length}));
