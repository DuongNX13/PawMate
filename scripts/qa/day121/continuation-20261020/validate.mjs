import assert from 'node:assert/strict';
export const FAMILIES=['Onboarding','PetEdit','VetMap','Notifications','RescueExpanded','RescueSelected','ShelterChat','MyRequests'];
export const PHASE={Onboarding:'ime',PetEdit:'ime',VetMap:'offline',Notifications:'recovery',RescueExpanded:'last',RescueSelected:'selected',ShelterChat:'ime',MyRequests:'last'};
export const LEGACY=['mobile/test/visual/goldens/day100/dt-04-rescue-expanded-text2-320x568.png','mobile/test/visual/goldens/day101/dt-05-selected-320x568-text2.png'];
export const ALLOWED=[
 'mobile/lib/core/widgets/pawmate_bottom_nav.dart',
 'mobile/test/core/widgets/day114_bottom_nav_layout_test.dart',
 'mobile/test/core/widgets/day116_adaptive_nav_test.dart',
 'mobile/test/core/widgets/day121_nav_readability_test.dart',
 'mobile/test/core/widgets/pawmate_bottom_nav_accessibility_test.dart',
 'mobile/test/features/rescue/day116_navigation_geometry_test.dart',
 'mobile/test/visual/day121_blocker_diagnostic_test.dart',
 'mobile/test/visual/day121_stress_platform_test.dart',...LEGACY];
export function checkDelta(before,after){
 const previous=new Map(before.map(r=>[r.path,r.sha256]));
 const current=new Map(after.map(r=>[r.path,r.sha256]));
 before.forEach(r=>assert(current.has(r.path),`Deleted source ${r.path}`));
 const delta=after.filter(r=>previous.get(r.path)!==r.sha256);
 for(const r of delta)assert(ALLOWED.includes(r.path)||/^mobile\/test\/visual\/goldens\/day121\/([A-Za-z]+)-(android|iOS)\.png$/.test(r.path),`Unapproved delta ${r.path}`);
 assert.deepEqual(delta.filter(r=>r.path.startsWith('mobile/lib/')).map(r=>r.path),[ALLOWED[0]]);
 return delta;
}
export function requireAcceptance(c){
 assert.equal(c.decision,'PASS');assert.equal(c.native_claim,false);assert.equal(c.day122_started,false);
 assert.equal(c.rows.length,16);assert.equal(new Set(c.rows.map(r=>r.id)).size,16);
 const paths=new Set();
 for(const f of FAMILIES)for(const p of ['android','iOS']){
  const r=c.rows.find(x=>x.id===`${f}-${p}`);assert(r);assert.equal(r.family,f);assert.equal(r.platform,p);
  assert.equal(r.verdict,'PASS');assert.equal(r.proof,'WIDGET_NOT_NATIVE');assert.equal(r.text_scale,2);
  assert.deepEqual(r.viewport,f==='ShelterChat'?[360,800]:[320,568]);
  assert.equal(r.test,`D121 ${f}-${p} text2 stress and interaction`);
  for(const k of ['receipt','golden','capture','semantics','metadata'])assert(r[k]?.path&&r[k].sha256&&r[k].bytes>0,`Missing ${k}`);
  assert(!paths.has(r.capture.path),'Duplicated screenshot proof');paths.add(r.capture.path);
 }
 assert.equal(c.adaptive_passed,10);assert.equal(c.existing_adaptive_passed,8);assert.equal(c.nav_passed,6);
 assert.equal(c.golden_count,24);assert.deepEqual(c.open_blockers,[]);assert.deepEqual(c.full_regression_exclusions,[]);
 assert.equal(c.provenance,'PASS');assert.equal(c.cleanup,'PASS');assert.equal(c.visual.decision,'PASS');
 assert.equal(c.visual.kind,'SELF_CHECK_NOT_INDEPENDENT');assert.equal(c.visual.resized,false);assert.equal(c.visual.source_fingerprint,c.source_fingerprint);
 assert(c.quality.regression_passed>=1525);assert.equal(c.quality.existing_skips.length,1);
 assert.equal(c.quality.existing_skips[0].name,'production logout revokes refresh and access tokens across sessions');
 assert(c.quality.coverage.percent>=80);
 for(const k of ['regression','analyze','build','harness'])assert(c.quality[k]?.path&&c.quality[k].sha256);
 return true;
}
