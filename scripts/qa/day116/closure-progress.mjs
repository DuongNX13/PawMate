import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ROOT,read,ref,inventory} from '../day113/reconcile.mjs';
import {fingerprint} from './evidence.mjs';
import {CLOSURE,PRODUCT} from './closure.mjs';
import {verifyArtifact} from '../day115/validate.mjs';

const text=p=>fs.readFileSync(path.resolve(ROOT,p),'utf8');
function execution(name) {
  const command=read(`${CLOSURE}/${name}.result.json`);
  const raw=text(command.stdout),events=raw.split(/\r?\n/).flatMap(l=>{try{return [JSON.parse(l)];}catch{return [];}});
  assert.equal(events.filter(e=>e.type==='done').length,1,`${name} not terminal`);
  const suites=new Map(events.filter(e=>e.type==='suite').map(e=>[e.suite.id,e.suite.path]));
  const tests=events.filter(e=>e.type==='testStart'&&!e.test.name.startsWith('loading ')&&!e.test.name.startsWith('('))
    .map(e=>({name:e.test.name,suite:suites.get(e.test.suiteID),...events.find(d=>d.type==='testDone'&&d.testID===e.test.id)}));
  return {command,tests,pins:['result.json','stdout.log','stderr.log'].map(s=>ref(`${CLOSURE}/${name}.${s}`)),summary:{exit_code:command.exit_code,passed:tests.filter(t=>t.result==='success'&&!t.skipped).length,failed:tests.filter(t=>t.result!=='success').map(t=>t.name),skipped:tests.filter(t=>t.skipped).map(t=>t.name),skip_reasons:events.filter(e=>e.type==='print'&&e.message.startsWith('Skip: ')).map(e=>e.message.slice(6).trim())}};
}

export function publishProgress() {
  const baseline=read(`${CLOSURE}/baseline.json`),files=inventory(),source=fingerprint(files);
  baseline.protected.forEach(verifyArtifact);
  verifyArtifact(baseline.prior_gate);
  const original=new Map(baseline.files.map(f=>[f.path,f]));
  const delta=files.filter(f=>original.get(f.path)?.sha256!==f.sha256);
  assert(delta.every(f=>f.path===PRODUCT||f.path.startsWith('mobile/test/')));
  assert(baseline.files.every(f=>files.some(n=>n.path===f.path)));
  const full=execution('full-final-r9'),focused=execution('replacement-final-captures-r9'),map=execution('map-fallback-safe-area-r9'),nav=execution('nav-c05-glyph-final-witness-r9');
  assert.equal(focused.command.exit_code,0);assert.equal(map.command.exit_code,0);
  assert.equal(focused.tests.length,8);assert.equal(map.tests.length,15);
  assert.equal(nav.tests.length,3);
  const missing='D116 C05 actual Rescue nav glyphs at 320 text1.3';
  assert.deepEqual(nav.summary.failed,[missing]);
  assert.deepEqual(full.summary.failed,[missing],'Another regression remains');
  assert.equal(full.summary.passed,1005);
  assert.deepEqual(full.summary.skip_reasons,['Requires the local PawMate backend and seeded mobile E2E account.']);
  for(const test of focused.tests) {
    assert.equal(test.result,'success');assert.equal(test.skipped,false);
    assert(full.tests.some(t=>t.name===test.name&&t.result==='success'&&!t.skipped));
  }
  const matrix=structuredClone(read(`${CLOSURE}/matrix-initial.json`));
  // Prior receipts stay historical. Refresh only refs for changed live files
  // through their exact dirty preimages; do not retag them as final execution.
  const historicalPin=p=>{
    if(!delta.some(d=>d.path===p.path))return p;
    const before=baseline.backup_files.find(b=>b.original.path===p.path&&b.original.sha256===p.sha256);
    assert(before,`No exact historical preimage for ${p.path}`);return before.copy;
  };
  for(const row of matrix.rows)row.evidence=row.evidence.map(historicalPin);
  function bind(state,family,run,select,folder) {
    const rows=matrix.rows.filter(r=>r.state_id===state&&r.family_id===family);assert.equal(rows.length,1);
    const tests=run.tests.filter(t=>select(t.name));assert(tests.length);
    assert(tests.every(t=>t.result==='success'&&!t.skipped));
    const media=fs.readdirSync(path.join(ROOT,CLOSURE,folder)).filter(n=>n.endsWith('.json')).map(n=>({data:read(`${CLOSURE}/${folder}/${n}`),base:n.slice(0,-5)}))
      .filter(m=>tests.some(t=>t.name===m.data.test));
    assert(media.length);
    const sourcePaths=[...new Set(tests.map(t=>'mobile/'+t.suite.replaceAll('\\','/').split('/mobile/')[1]))];
    Object.assign(rows[0],{status:'TESTED',reason:'Named production-owner actions and outcomes passed with declared doubles; not live network/persistence/native proof.',
      proof:{execution:'PASS',test_names:tests.map(t=>t.name),source_fingerprint:source,scope:'WIDGET_WITH_DECLARED_DOUBLES',current_full_named_results:'PASS',global_full_gate:'FAIL_C05',equivalence:'Map production/test unchanged since map capture; other source changes are unrelated test witnesses.'},
      evidence:[...sourcePaths.map(ref),...run.pins,...full.pins,...media.flatMap(m=>['png','json','semantics.txt'].map(s=>ref(`${CLOSURE}/${folder}/${m.base}.${s}`)))]});
  }
  bind('ST-15','P2-05',map,n=>n.includes('permission retry'),'map-complete-captures');
  bind('ST-03','P2-01',focused,n=>n.includes('ST-03'),'replacement-final-captures');
  for(const state of ['ST-11','ST-12'])bind(state,'P1-14',focused,n=>n.includes('ST-11 ST-12'),'replacement-final-captures');
  bind('ST-22','P2-04',focused,n=>n.includes('ST-22'),'replacement-final-captures');
  const srs=read(`${CLOSURE}/srs-all-owners.json`),route='mobile/lib/app/router/app_router.dart';
  const dispositions=[
    ['ST-01','P1-01','01_Onboarding','mobile/lib/features/onboarding/presentation/onboarding_screen.dart','Network-offline trigger has no network boundary on local onboarding; SRS row58 specifies local draft until authentication. Local restore/save errors remain separate obligations.'],
    ['ST-02','P1-01','01_Onboarding','mobile/lib/features/onboarding/presentation/onboarding_screen.dart','Server-error/retry has no server request on local onboarding. SRS row80 stores draft locally and moves to register, not a network submission on this owner.'],
    ['ST-23','P2-13','13_Health_Hub','mobile/lib/features/health_hub/presentation/health_hub_screen.dart','Health Hub owns knowledge/reminder/vet links, not a map canvas/provider; map-service fallback belongs to map surfaces. Other Health Hub states remain open.'],
    ['ST-24','P2-14','14_Notification_Preferences','mobile/lib/features/profile/presentation/notification_preferences_screen.dart','Notification Preferences owns account switches/quiet hours/save, not the notification message collection. Empty notifications belongs to Notification Center. Load/save errors remain applicable.'],
    ['UX-27','P2-15','15_Privacy_Defaults','mobile/lib/features/profile/presentation/privacy_defaults_screen.dart','Privacy Defaults is an owner defaults form, not a secondary collection. Its load/save/privacy obligations remain applicable.'],
  ].map(([state_id,family_id,sheet,owner,reason])=>{
    const b=srs.find(x=>x.sheet===sheet);assert(b);
    assert.equal(ref(b.workbook).sha256,b.sha256);
    const excerpts=b.rows.filter(r=>[5,6,58,80].includes(r.row)).map(r=>({row:r.row,cells:r.cells}));
    const disposition={state_id,family_id,decision:'NOT_APPLICABLE_VERIFIED',basis:'Specific owner/function and runtime-route precedence; generic coverage binding is retained, not rewritten.',reason,srs:{workbook:ref(b.workbook),sheet,excerpts},route:ref(route),source:ref(owner),reviewer:'SELF_CHECK',limits:'Not a blanket exemption from other state requirements.'};
    const row=matrix.rows.find(r=>r.state_id===state_id&&r.family_id===family_id);assert.equal(row.status,'RECONCILIATION_REQUIRED');
    Object.assign(row,{status:'NOT_APPLICABLE_VERIFIED',reason,disposition,evidence:[ref(`${CLOSURE}/srs-all-owners.json`),ref(b.workbook),ref(route),ref(owner)]});
    return disposition;
  });
  matrix.counts={total:150,tested:matrix.rows.filter(r=>r.status==='TESTED').length,not_applicable_verified:5,review_required:matrix.rows.filter(r=>r.status==='REVIEW_REQUIRED').length,reconciliation_required:matrix.rows.filter(r=>r.status==='RECONCILIATION_REQUIRED').length};
  assert.deepEqual(matrix.counts,{total:150,tested:85,not_applicable_verified:5,review_required:59,reconciliation_required:1});
  matrix.current_source_fingerprint=source;
  matrix.historical_receipts_require_final_equivalence=true;
  const pins=[...new Map([...matrix.rows.flatMap(r=>r.evidence),...nav.pins,ref('mobile/test/features/rescue/day116_navigation_geometry_test.dart')].map(p=>[p.path,p])).values()];
  pins.forEach(verifyArtifact);
  const build=read(`${CLOSURE}/build-current-r9.result.json`),analyze=read(`${CLOSURE}/analyze-current-r9.result.json`);assert.equal(build.exit_code,0);assert.equal(analyze.exit_code,0);
  const lcov=text('mobile/coverage/lcov.info').split(/\r?\n/),sum=k=>lcov.filter(l=>l.startsWith(k+':')).reduce((n,l)=>n+Number(l.slice(3)),0);
  const output=`${CLOSURE}/progress-w3`;assert(!fs.existsSync(path.join(ROOT,output)));fs.mkdirSync(path.join(ROOT,output));
  const write=(n,v)=>fs.writeFileSync(path.join(ROOT,output,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
  write('source.json',{fingerprint:source,files,deltas:delta});
  write('state-application-matrix.json',matrix);write('applicability-dispositions.json',{dispositions,remaining:['ST-03/P1-01: local async restoration versus explicit first-load skeleton requirement; unresolved, not N/A.']});
  write('quality.json',{full:full.summary,analyze,build,coverage:{hit:sum('LH'),total:sum('LF'),percent:100*sum('LH')/sum('LF')},review:'SELF_CHECK',native:'NOT_RUN',dependency_audit:'Not rerun: no dependency/infra changes; lockfile protected.'});
  write('replacement-proof.json',{historical_campaigns:'STOPPED_UNCHANGED',replacement_cases:focused.tests,success_cta_count:2,map:map.summary,reminder_error_geometry:'Explicit production fonts, fully scrolled error does not overlap fixed CTA; screenshot alone at stale offset was not a product verdict.'});
  write('acceptance-validation.json',{decision:'BLOCKED',day:116,counts:matrix.counts,open_binding_count:60,defects:[{id:'D116-P02',obligation:'C05',owner:'PawMateBottomNav',witness:nav.summary,permission:'OUTSIDE_MAP_ALLOWLIST; no production change'}],source_fingerprint:source,next_day_started:false});
  write('provenance-validation.json',{decision:'PASS',protected_verified:baseline.protected.length,production_changes:delta.filter(p=>p.path===PRODUCT),historical_gate:baseline.prior_gate,hash_pins:pins.length});
  write('cleanup-validation.json',{decision:'PASS',scope:'All local Flutter/Node commands terminal; no device/cloud/test-account resource created.',next_day_started:false});
  write('pins.json',{files:pins});
  console.log(JSON.stringify({output,source,counts:matrix.counts,full:full.summary,decision:'BLOCKED'}));
}
if(process.argv[2]==='publish')publishProgress();
