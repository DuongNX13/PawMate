import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ROOT, read, ref} from '../day113/reconcile.mjs';

const day='output-evidence/ui-v033-v034-runtime/day-122';
const r62=`${day}/closure-20261118-r62`;
const runs=[r62, `${r62}-c1`].filter(p=>fs.existsSync(path.join(ROOT,p,'terminal.json')));
const script='scripts/qa/day122-closure';
const reportRef=ref(`${day}/rescue-state-r61-20261118.json`);
assert.equal(reportRef.sha256,'e28d65061bdd03e88d8803f3f01b852fb77a73ec8ec3c1793559863a2eb20215');
const previous=read(reportRef.path);
assert.deepEqual(previous.visual,{PASS:99,FAIL:9,CAPTURE_REQUIRED:5});
const buildRef=ref(`${r62}-build/apk.json`);
const build=read(buildRef.path);
const source=read(`${day}/closure-20261020-r4/baseline.json`).source;
assert.equal(source.length,852);
for(const p of [...source,build.apk,build.target,build.gate,build.fixture_part,build.stressContract,build.source_copy,...build.fixture])assert.deepEqual(ref(p.path),p);
const gate=read(build.gate.path);
assert.deepEqual([gate.decision,gate.day123],['BLOCKED','NOT_STARTED']);
const refs=Object.fromEntries(process.argv.slice(2).map(v=>{
 const split=v.match(/^(ANDROID-STRESS-Rescue(?:Expanded|Selected)-(?:initial|top-\d+|activated|selected-\d+|expanded-\d+|full-\w+-end-\d+|return-close-\d+|return-detail-\d+|detail-destination|dismissed|collapsed|returned-from-detail|seek-\d+))=([a-f0-9]{64})$/u);
 assert.ok(split,'Use original PNG stage=sha256');return split.slice(1);
}));
assert.equal(Object.keys(refs).length,process.argv.length-2,'Duplicate review checkpoint');
const ids=['ANDROID-STRESS-RescueExpanded','ANDROID-STRESS-RescueSelected'];
const seen=new Set();
const fallback=read(`${day}/reconciliation-20261110-visual/next-queue.json`);
const attempts=[];
let results=[];
function absolute(p){return path.join(ROOT,p);}
for(const run of runs){
 const final=run.endsWith('-c1');
 const get=name=>read(`${run}/${name}.json`);
 const pin=name=>ref(`${run}/${name}`);
 const raw=name=>fs.readFileSync(absolute(`${run}/${name}`),'utf8');
 const terminal=get('terminal');
 assert.equal(terminal.run_error,null);
 const clean=terminal.cleanup;
 assert.ok(clean.settings_restored&&clean.original_avd_unchanged&&clean.original_gate_unchanged&&!clean.restore_error&&!clean.stop_error&&!clean.log_error);
 assert.deepEqual([clean.owned_stop.decision,clean.owned_stop.serial_absent,clean.owned_stop.ports_absent],['PASS',true,true]);
 const baseline=get('device-baseline'), restored=get('restore-readback');
 assert.ok(restored.restored && restored.consecutive_matches===2);
 for(const sample of restored.samples.slice(-2)){assert.deepEqual(sample.state,baseline);assert.deepEqual(sample.differences,[]);}
 const dispatch=get('dispatch'), installed=get('installed'), display=get('stress-display');
 assert.deepEqual(dispatch.apk,build.apk);
 assert.equal(dispatch.runner_sha,ref(`${script}/Invoke-RescueStressR62${final?'Correction':''}.ps1`).sha256);
 assert.equal(dispatch.oracle_sha,ref(`${script}/RescueStressR62Oracle.ps1`).sha256);
 assert.deepEqual([installed.api,installed.serial,installed.hash,display.font],[35,'emulator-5556',build.apk.sha256,'2.0']);
 assert.ok(display.size.includes('Override size: 960x1704')&&display.density.includes('Override density: 480'));
 assert.equal(get('offline').accepted,true);
 const journal=get('commands');
 const log=raw('logcat-final.txt').split(/\r?\n/u);
 const reports=ids.map(id=>{
  const row=get(id), beforeTime=Number(raw(`${id}-clock-start.txt`)), afterTime=Number(raw(`${id}-clock-end.txt`));
  assert.deepEqual([row.id,row.dp,row.physical,row.font,row.apk_sha256],[id,[320,568],[960,1704],'2.0',build.apk.sha256]);
  assert.ok(Number.isInteger(row.app_pid)&&row.app_pid>0&&row.stages[0]==='initial');
  assert.equal(new Set(row.stages).size,row.stages.length);
  const tag=final?'D122_R62C1':'D122_R62';
  const marker=kind=>log.findIndex(line=>line.includes(tag)&&line.endsWith(`${kind}:${id}`));
  const lo=marker('BEGIN'), hi=marker('END');
  const epoch=line=>Number(line.trim().split(/\s+/u)[0]);
  assert.ok(lo>=0&&hi>lo&&epoch(log[lo])>=beforeTime-0.001&&epoch(log[hi])<=afterTime+0.001);
  const signals=log.slice(lo,hi+1).filter(line=>/FATAL EXCEPTION|am_anr|ANR in |am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line));
  const first=journal.findIndex(c=>c.argv?.includes(`BEGIN:${id}`));
  const end=journal.findIndex(c=>c.argv?.includes(`END:${id}`));
  assert.ok(first>=0&&end>first);
  const commands=journal.slice(first,end).filter(c=>c.argv?.[3]==='input');
  const taps=commands.filter(c=>c.argv[4]==='touchscreen'&&c.argv[5]==='tap');
  assert.equal(taps.length,row.actions.length);
  const full=row.status==='NATIVE_STRESS_CAPTURED_REVIEW_REQUIRED'&&!row.first_failure;
  if(full){assert.equal(commands.length,row.stages.length-1);assert.equal(signals.length,0);}
  for(let i=0;i<taps.length;i++){
   const a=row.actions[i],p=get(`${id}-${a.before}-oracle`).landmarks[a.key];
   assert.deepEqual(taps[i].argv.slice(6).map(Number),a.point);
   assert.ok(p.full&&p.enabled&&taps[i].exit_code===0&&row.stages.indexOf(a.after)>row.stages.indexOf(a.before));
   if(['expand','collapse'].includes(a.key)){
    const match=raw(`${id}-${a.before}.xml`).matchAll(/<node\b[^>]+>/gu);
    const hit=[...match].map(m=>m[0]).filter(m=>m.includes(`content-desc="${a.label}"`));
    assert.equal(hit.length,1);
    for(const attr of ['class="android.widget.Switch"','checkable="true"','enabled="true"',`checked="${a.key==='collapse'}"`])assert.ok(hit[0].includes(attr));
    const post=get(`${id}-${a.after}-oracle`).landmarks;
    // This is a screen-coordinate touch and state transition, not a TalkBack action.
    assert.ok(a.key==='expand'?post.row2&&!post.expand:post.expand&&!post.collapse&&!post.row4);
   }else assert.equal(p.clickable,true);
   assert.deepEqual([a.target,a.label],[p.bounds,p.label]);
  }
  const [nav,body]=((o)=>[o.nav,o.body])(get(`${id}-initial-oracle`));
  assert.deepEqual(Object.keys(nav),['Home','Vet','Health','Rescue','Profile']);
  const pictures=[];
  for(const stage of row.stages){
   const file=`${id}-${stage}`,oracle=get(`${file}-oracle`);
   if(stage!=='detail-destination'){assert.deepEqual(oracle.nav,nav);assert.deepEqual(oracle.body,body);}
   const png=fs.readFileSync(absolute(`${run}/${file}.png`));
   assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[960,1704]);
   const image=pin(`${file}.png`);
   if(refs[file]===image.sha256){seen.add(file);pictures.push({stage,image});}
  }
  const previousFrame=fallback.capture_required.find(e=>e.id===id);
  assert.ok(previousFrame);
  const actionable=pictures.some(p=>p.stage==='activated'||p.stage.startsWith('expanded-')||p.stage.startsWith('selected-'));
  const copy=pictures.find(p=>p.stage==='initial');
  const verified=Boolean(copy&&actionable);
  if(full){
   assert.deepEqual(row.actions.map(a=>a.key),id.endsWith('Expanded')?['expand','collapse']:['marker','detail','close']);
   const terminalStage=id.endsWith('Expanded')?'collapsed':'dismissed';
   assert.equal(row.stages.at(-1),terminalStage);
   if(id.endsWith('Selected'))assert.equal(get(`${id}-detail-destination-oracle`).title,'Chi tiết tin báo');
  }
  return { id,static_visual:verified?'FAIL':'CAPTURE_REQUIRED',playback:full?'INTERACTION_VERIFIED':'PARTIAL_INTERACTION',
   first_failure:row.first_failure??null,defects:verified?['D122-R61-COPY-01']:[],known_visual:verified?'Báo mất renders Gửi thông tin… with the card fully inside the viewport':null,
   coverage:row.coverage??null,nav,log:{process:row.app_pid,signals:signals.length,start:beforeTime,end:afterTime},timeline:pin(`${id}.json`),pictures,
   historical_endpoint_evidence:previousFrame.evidence };
 });
 attempts.push({run,evidence:['terminal.json','dispatch.json','installed.json','offline.json','restore-readback.json','logcat-final.txt','commands.json'].map(pin),rows:reports});
 if(reports.some(p=>p.static_visual==='FAIL'))results=reports;
}
assert.equal(seen.size,Object.keys(refs).length,'Unmatched stage hashes');
assert.equal(results.length,2,'Review the native initial copy and a post-action checkpoint for each family');
const count=results.filter(r=>r.static_visual==='FAIL').length;
assert.equal(count,2,'Both stress copy dispositions require review');
const visual={PASS:99,FAIL:9+count,CAPTURE_REQUIRED:5-count};
const receipt={decision:gate.decision,day123:gate.day123,status:'PARTIAL_NOT_DAY122_ACCEPTANCE',visual,total_visual:113,
 source_count:source.length,build:buildRef,previous:reportRef,results,attempts};
fs.writeFileSync(absolute(`${day}/rescue-stress-r62-20261118.json`),`${JSON.stringify(receipt,null,2)}\n`,{flag:'wx'});
console.log(JSON.stringify({visual,results:results.map(({id,static_visual,playback,first_failure})=>({id,static_visual,playback,first_failure}))}));
