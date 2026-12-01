import test from 'node:test';
import assert from 'node:assert/strict';
import {allowed,checkDelta,checkRows,checkTests,expectedTests,VIEWPORTS,PROD} from './validate.mjs';
import {FAMILIES} from './baseline.mjs';

const rows=()=>FAMILIES.flatMap(family=>VIEWPORTS.map(([width,height])=>({id:`${family}-${width}x${height}`,family,width,height,verdict:'PASS',top_safe_area:24,bottom_safe_area:34,screenshot:{},semantics:{},metadata:{},golden:{},source:{},receipt:{},test:'named'})));
const tests=()=>expectedTests().map(name=>({name,source:'mobile/test/visual/day119_detail_responsive_test.dart',skipped:false}));
const delta=()=>[
  {path:PROD,sha256:'new'},
  ...['mobile/test/test_support/day119_detail_support.dart','mobile/test/visual/day119_detail_responsive_test.dart'].map(path=>({path,sha256:'new'})),
  ...FAMILIES.flatMap(f=>VIEWPORTS.map(([w,h])=>({path:`mobile/test/visual/goldens/day119/${f}-${w}x${h}.png`,sha256:'new'})))];
test('positive 12 unique rows',()=>checkRows(rows()));
test('missing row rejected',()=>assert.throws(()=>checkRows(rows().slice(1))));
test('duplicate row rejected',()=>{const r=rows();r[0]=r[1];assert.throws(()=>checkRows(r));});
test('wrong safe area rejected',()=>{const r=rows();r[0].bottom_safe_area=0;assert.throws(()=>checkRows(r));});
test('wrong width rejected',()=>{const r=rows();r[0].width=320;assert.throws(()=>checkRows(r));});
test('partial verdict rejected',()=>{const r=rows();r[0].verdict='REVIEW_REQUIRED';assert.throws(()=>checkRows(r));});
for(const field of ['screenshot','semantics','metadata','receipt','test','source','golden'])test(`missing ${field} rejected`,()=>{const r=rows();delete r[0][field];assert.throws(()=>checkRows(r));});
test('positive exact named 27 test identities',()=>checkTests(tests()));
test('missing risk test rejected',()=>assert.throws(()=>checkTests(tests().slice(1))));
test('skip rejected',()=>{const t=tests();t[0].skipped=true;assert.throws(()=>checkTests(t));});
test('wrong source rejected',()=>{const t=tests();t[0].source='another.dart';assert.throws(()=>checkTests(t));});
test('duplicate identity rejected',()=>{const t=tests();t[0]=t[1];assert.throws(()=>checkTests(t));});
test('wrong named test rejected',()=>{const t=tests();t[0].name='different';assert.throws(()=>checkTests(t));});
test('positive strict layout plus 14 additions delta',()=>checkDelta([{path:PROD,sha256:'old'}],delta()));
test('removed protected source rejected',()=>assert.throws(()=>checkDelta([{path:'mobile/pubspec.lock',sha256:'old'}],delta())));
test('unapproved production mutation rejected',()=>assert.throws(()=>checkDelta([{path:PROD,sha256:'old'}],[...delta(),{path:'mobile/lib/core/widgets/pawmate_bottom_nav.dart',sha256:'new'}])));
test('missing golden rejected',()=>assert.throws(()=>checkDelta([{path:PROD,sha256:'old'}],delta().slice(1))));
test('navigation and shield are locked',()=>{assert.equal(allowed('mobile/lib/core/widgets/pawmate_bottom_nav.dart'),false);assert.equal(allowed('mobile/assets/icons/navigation/rescue.png'),false);});
test('backend router locks and historical goldens locked',()=>{for(const p of ['backend/src/index.ts','mobile/pubspec.lock','mobile/lib/app/router/app_router.dart','mobile/test/visual/goldens/day118/P1-05-390x844.png'])assert.equal(allowed(p),false);});
