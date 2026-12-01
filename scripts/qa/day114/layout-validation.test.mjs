import assert from 'node:assert/strict';
import {validateGlyphs,validateEquivalence} from './layout-validation.mjs';
const metrics=['Home','Vet','Health','Rescue','Profile'].map(label=>({label,
  did_exceed_max_lines:false,height:72,full_height:72,top:491,bottom:563,
  usable_bottom:568,glyph_bottom:561.445,font_scale:2}));
assert.equal(validateGlyphs(metrics).decision,'PASS');
const mutations=[m=>m.pop(),m=>m[1].label=m[0].label,m=>m[0].did_exceed_max_lines=true,
  m=>m[0].height=36,m=>m[0].bottom=580,m=>m[0].glyph_bottom=570,
  m=>m[0].font_scale=1,m=>delete m[0].glyph_bottom,m=>m[0].usable_bottom=600];
for(const change of mutations) {const m=structuredClone(metrics);change(m);assert.throws(()=>validateGlyphs(m));}
assert.throws(()=>validateGlyphs(metrics,{safeBottom:34}));
const old=[{path:'mobile/lib/owner.dart',bytes:1,sha256:'a'.repeat(64)}];
const now=[...old,{path:'mobile/test/core/widgets/day114_bottom_nav_layout_test.dart',bytes:2,sha256:'b'.repeat(64)}];
assert.equal(validateEquivalence(old,now).decision,'PASS');
const bad=structuredClone(now);bad[0].sha256='c'.repeat(64);assert.throws(()=>validateEquivalence(old,bad));
assert.throws(()=>validateEquivalence(old,[...now,{path:'mobile/lib/rogue.dart',bytes:2,sha256:'b'.repeat(64)}]));
console.log(JSON.stringify({decision:'PASS',positive:2,negative:12,total:14}));
