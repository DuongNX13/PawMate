import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../../day113/reconcile.mjs';
import {verifyArtifact} from '../../day115/validate.mjs';
import {fingerprint} from '../../day116/evidence.mjs';
import {parseExecution} from '../../day117/reconcile.mjs';
import {OUT,OLD,write} from './baseline.mjs';
import {FAMILIES,PHASE,LEGACY,checkDelta,requireAcceptance} from './validate.mjs';
const abs=p=>path.resolve(ROOT,p);
const walk=p=>fs.readdirSync(abs(p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${p}/${e.name}`):[`${p}/${e.name}`]);
function command(n){const r=read(`${OUT}/${n}.result.json`);assert.equal(r.exit_code,0,n);return{r,pin:ref(`${OUT}/${n}.result.json`),stdout:fs.readFileSync(r.stdout,'utf8')};}
const verifyDeep=v=>{if(!v||typeof v!=='object')return;if(typeof v.path==='string'&&typeof v.sha256==='string'&&typeof v.bytes==='number'){verifyArtifact(v);return;}Object.values(v).forEach(verifyDeep);};
const gatePath='docs/management/gates/D121-EXIT-20261020.json';
if(process.argv[2]==='collect'){
 const b=read(`${OUT}/baseline.json`);b.snapshots.forEach(s=>verifyArtifact(s.snapshot));
 const saved=new Map(b.snapshots.map(s=>[s.original.path,s]));
 for(const r of b.previous_pins){const s=saved.get(r.path);if(s){assert.equal(s.original.sha256,r.sha256);assert.equal(s.snapshot.sha256,r.sha256);verifyArtifact(s.snapshot);}else verifyArtifact(r);}
 verifyArtifact(b.previous_gate);assert.equal(read(b.previous_gate.path).decision,'BLOCKED');
 const files=inventory(),fp=fingerprint(files),delta=checkDelta(b.files,files);
 const focused=command('focused-clean'),tests=parseExecution(focused.r,focused.stdout);assert.equal(tests.length,40);assert(tests.every(t=>!t.skipped));
 const adaptive=tests.filter(t=>t.name.startsWith('D121 adaptive'));assert.equal(adaptive.length,10);
 for(const p of ['android','iOS'])for(const k of ['back','dialog','sheet','date','time'])assert(adaptive.some(t=>t.name===`D121 adaptive ${p} ${k} text2 cancellation value and semantics`));
 const png=walk(`${OUT}/verified-captures`).filter(p=>p.endsWith('.png'));assert.equal(png.length,58);
 assert.equal(read(`${OUT}/review-boards/index.json`).length,16);
 for(const p of png){const m=read(p.replace(/\.png$/,'.json'));const size=m.id.startsWith('ShelterChat')?[360,800]:[320,568];assert.deepEqual(m.viewport,size);const image=fs.readFileSync(abs(p));assert.equal(image.readUInt32BE(16),size[0]);assert.equal(image.readUInt32BE(20),size[1]);}
 for(const p of png){const m=read(p.replace(/\.png$/,'.json'));assert.equal(m.source_fingerprint,fp);assert.equal(m.proof,'WIDGET_PLATFORM_SIMULATION_WITH_STATE_DOUBLES_NOT_NATIVE');assert(Date.parse(m.at)>=Date.parse(focused.r.started_at)&&Date.parse(m.at)<=Date.parse(focused.r.finished_at));assert.equal(ref(p).sha256,ref(p.replace('/verified-captures/','/final-captures/')).sha256,'Reviewed pixels drift');}
 const rows=FAMILIES.flatMap(f=>['android','iOS'].map(p=>{
  const id=`${f}-${p}`,test=`D121 ${id} text2 stress and interaction`;assert(tests.some(t=>t.name===test));
  const base=`${OUT}/verified-captures/${id}-${PHASE[f]}`;const meta=read(base+'.json');assert.equal(meta.test,test);assert.equal(meta.id,`${id}-${PHASE[f]}`);assert.equal(meta.text_scale,2);assert.equal(meta.platform,p);
  assert(fs.readFileSync(abs(base+'.semantics.txt'),'utf8').length>50);
  return{id,family:f,platform:p,viewport:f==='ShelterChat'?[360,800]:[320,568],text_scale:2,proof:'WIDGET_NOT_NATIVE',verdict:'PASS',test,receipt:focused.pin,golden:ref(`mobile/test/visual/goldens/day121/${id}.png`),capture:ref(base+'.png'),metadata:ref(base+'.json'),semantics:ref(base+'.semantics.txt')};
 }));
 const reg=command('regression-clean');assert.deepEqual(reg.r.command.slice(1),['test','--coverage','--reporter','json']);const all=parseExecution(reg.r,reg.stdout);
 const analyze=command('analyze-clean'),build=command('build-clean'),harness=command('harness-final'),runtime=command('harness-runtime');
 assert.match(analyze.stdout,/No issues found/);assert.match(harness.stdout,/pass 34/);assert.equal(JSON.parse(runtime.stdout).findingCount,0);
 for(const [src,dst] of [['mobile/build/app/outputs/flutter-apk/app-debug.apk','production-debug.apk'],['mobile/coverage/lcov.info','coverage.lcov']])fs.copyFileSync(abs(src),abs(`${OUT}/${dst}`),fs.constants.COPYFILE_EXCL);
 const lcov=fs.readFileSync(abs(`${OUT}/coverage.lcov`),'utf8');const sum=p=>lcov.split(/\r?\n/).filter(l=>l.startsWith(p)).reduce((n,l)=>n+Number(l.slice(p.length)),0);const hit=sum('LH:'),total=sum('LF:');
 const coverage={hit,total,percent:100*hit/total,lcov:ref(`${OUT}/coverage.lcov`)};write('coverage-summary.json',coverage);
 const defaults=b.files.filter(r=>r.path.includes('/goldens/')&&!r.path.includes('/goldens/day121/')&&!LEGACY.includes(r.path));defaults.forEach(verifyArtifact);
 const visual={decision:'PASS',kind:'SELF_CHECK_NOT_INDEPENDENT',source_fingerprint:fp,resized:false,reviewed_at:new Date().toISOString(),captures:png.map(ref),boards:read(`${OUT}/review-boards/index.json`).map(r=>{assert.equal(r.resized,false);return ref(r.board);}),unchanged_historical_goldens:defaults.length,
  notes:['All16 original-resolution boards inspected:58 current captures plus4 legacy before/after originals.','Large text:five icon targets + complete selected caption; no mid-word labels; standard text preserved.','Scrolled content at viewport edges is not a clipped fixed label; focal CTAs reachable and geometry checked.','Material date summary is SDK-ellipsized; full editable date remains visible. Native IME wheel/audio/service correctness not claimed.','Debug ribbon/QA route sentinels and test phone0900000000 are fixtures, not production visual or real PII.']};write('visual-review.json',visual);
 const cleanup=read(`${OUT}/cleanup-observation.json`);assert.equal(cleanup.decision,'PASS');assert.deepEqual(cleanup.owned_active_writers,[]);
 write('source-current.json',{at:new Date().toISOString(),files,fingerprint:fp,delta});
 write('provenance-validation.json',{decision:'PASS',source_fingerprint:fp,previous_pins:b.previous_pins.length,preimages:b.snapshots.length,delta,unchanged_historical_goldens:defaults.length,historical_gate_preserved:true});
 write('cleanup-validation.json',{decision:'PASS',observation:ref(`${OUT}/cleanup-observation.json`),native_devices_touched:false,cloud_writes:0});
 const c={day:121,decision:'PASS',at:new Date().toISOString(),source_fingerprint:fp,rows,adaptive_passed:adaptive.length,existing_adaptive_passed:8,nav_passed:6,golden_count:fs.readdirSync(abs('mobile/test/visual/goldens/day121')).filter(n=>n.endsWith('.png')).length,open_blockers:[],full_regression_exclusions:[],provenance:'PASS',cleanup:'PASS',native_claim:false,day122_started:false,visual,quality:{regression_passed:all.filter(t=>!t.skipped).length,existing_skips:all.filter(t=>t.skipped),coverage,regression:reg.pin,analyze:analyze.pin,build:build.pin,harness:harness.pin,runtime:runtime.pin},production_debug_apk:ref(`${OUT}/production-debug.apk`),counterfactual:{onboarding_red:ref(`${OUT}/onboarding-diagnostic-red.result.json`),onboarding_green:ref(`${OUT}/onboarding-diagnostic-green.result.json`),nav_red:ref(`${OUT}/nav-counterfactual-red.result.json`),nav_green:ref(`${OUT}/focused-clean.result.json`)},first_failures:['full-regression-first','analyze-final','nav-readability-red'].map(n=>ref(`${OUT}/${n}.result.json`))};
 requireAcceptance(c);verifyDeep(c);write('acceptance-manifest.json',c);write('acceptance-validation.json',{decision:'PASS',variants:16,families:8,adaptive:10,existing_adaptive:8,navigation:6,goldens:24,regression: c.quality.regression_passed,existing_skips:1,exclusions:[],native_claim:false});
 console.log(JSON.stringify({decision:'PASS',source:files.length,fingerprint:fp,delta:delta.length,coverage,regression:c.quality.regression_passed,unchanged_goldens:defaults.length}));
}
if(process.argv[2]==='gate'){
 const c=read(`${OUT}/acceptance-manifest.json`);requireAcceptance(c);verifyDeep(c);assert.equal(c.source_fingerprint,fingerprint(inventory()));
 const artifacts=Object.fromEntries(['acceptance-manifest.json','acceptance-validation.json','provenance-validation.json','cleanup-validation.json','coverage-summary.json','visual-review.json','source-current.json'].map(n=>[n,ref(`${OUT}/${n}`)]));
 const gate={day:121,decision:'PASS',at:new Date().toISOString(),source_fingerprint:c.source_fingerprint,behavioral_variants_passed:16,behavioral_variants_required:16,families_passed:8,adaptive_passed:10,existing_adaptive_passed:8,navigation_tests:6,goldens:24,open_blockers:[],quality:c.quality,artifacts,previous_gate:ref('docs/management/gates/D121-EXIT-20261019.json'),report:ref('docs/qa/day121/DAY121_CLOSURE_REPORT_20261020.md'),native_claim:false,day122_started:false};
 fs.writeFileSync(abs(gatePath),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({gate:gatePath,decision:'PASS'}));
}
if(process.argv[2]==='seal'){
 const c=read(`${OUT}/acceptance-manifest.json`);requireAcceptance(c);assert.equal(c.source_fingerprint,fingerprint(inventory()));verifyDeep(c);
 const paths=[...walk(OUT),...walk('scripts/qa/day121/continuation-20261020'),'docs/qa/day121/DAY121_CLOSURE_REPORT_20261020.md',gatePath,'docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md','docs/management/pawmate_v033_v034_day_by_day_roadmap_v1_0_2026-08-26.md',...inventory().map(r=>r.path)];
 const stable=[...new Set(paths)].map(ref);stable.forEach(verifyArtifact);write('publication-seal.json',{decision:'SEALED_PASS_WIDGET_SCOPE',at:new Date().toISOString(),source_fingerprint:c.source_fingerprint,stable_files:stable});
 read(`${OUT}/publication-seal.json`).stable_files.forEach(verifyArtifact);console.log(JSON.stringify({decision:'SEALED_PASS_WIDGET_SCOPE',pins:stable.length}));
}
