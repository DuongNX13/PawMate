import assert from 'node:assert/strict';

const labels=['Home','Vet','Health','Rescue','Profile'];
export function validateGlyphs(metrics,{safeBottom=0}={}) {
  assert.deepEqual(metrics.map(m=>m.label),labels,'Missing/duplicate navigation label');
  for(const m of metrics) {
    for(const k of ['height','full_height','top','bottom','usable_bottom','glyph_bottom','font_scale'])
      assert.equal(Number.isFinite(m[k]),true,`Invalid metric ${k}`);
    assert.equal(m.did_exceed_max_lines,false,`${m.label} clipped`);
    assert.equal(m.font_scale,2,'Do not clamp accessibility text scale');
    assert.equal(m.usable_bottom,568-safeBottom);
    assert(m.height>=m.full_height-0.1,'Hidden line');
    assert(m.top>=0 && m.bottom<=568-safeBottom && m.bottom>m.top,'Outside viewport/safe area');
    assert(m.glyph_bottom<=m.bottom+0.1 && m.glyph_bottom>m.top,'Glyph paint clipped');
  }
  return {decision:'PASS',labels:labels.length,safe_bottom:safeBottom,text_scale:2};
}
export function validateEquivalence(oldFiles,newFiles) {
  const lookup=new Map(newFiles.map(p=>[p.path,p]));
  for(const pin of oldFiles) assert.deepEqual(lookup.get(pin.path),pin,`Source drift ${pin.path}`);
  const old=new Set(oldFiles.map(p=>p.path));
  const added=newFiles.filter(p=>!old.has(p.path));
  assert.deepEqual(added.map(p=>p.path),['mobile/test/core/widgets/day114_bottom_nav_layout_test.dart']);
  return {decision:'PASS',unchanged_inputs:oldFiles.length,production_delta:0,test_files_added:1};
}
