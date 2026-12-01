import test from 'node:test';
import assert from 'node:assert/strict';
import {androidMetrics} from './native-metrics.mjs';

const make = (ime=false) => ({size:'Physical size: 1080x2400\nOverride size: 1080x2400',density:'Physical density: 420\nOverride density: 480',packageName:'com.pawmate.pawmate_mobile',
  window:`mCurrentFocus=Window{xyz u0 com.pawmate.pawmate_mobile/.MainActivity}
  WindowInsetsStateController
    InsetsState
      mDisplayFrame=Rect(0, 0 - 1080, 2400)
      InsetsSource id=3 type=ime frame=[0,1400][1080,2400] visible=${ime} flags= sideHint=BOTTOM
      InsetsSource id=27 type=displayCutout frame=[0,0][1080,136] visible=true flags= sideHint=TOP
      InsetsSource id=1 type=statusBars frame=[0,0][1080,136] visible=true flags= sideHint=TOP
      InsetsSource id=2 type=navigationBars frame=[0,2328][1080,2400] visible=true flags= sideHint=BOTTOM
    InsetsSourceProviders:`});
test('Android display/cutout readback without IME',()=>assert.deepEqual(androidMetrics(make()),{physical:[1080,2400],dpr:3,view_padding:[0,136,0,72],view_insets:[0,0,0,0],padding:[0,136,0,72]}));
test('IME affects padding, not stable view padding',()=>{const m=androidMetrics(make(true));assert.equal(m.view_insets[3],1000);assert.equal(m.padding[3],0);assert.equal(m.view_padding[3],72);});
test('Hidden IME with Android optional visibleFrame is present but contributes zero inset',()=>{
 const input=make();input.window=input.window.replace('frame=[0,1400][1080,2400] visible=false','frame=[0,0][0,0] visibleFrame=[0,2256][1080,2400] visible=false');
 assert.deepEqual(androidMetrics(input).view_insets,[0,0,0,0]);
});
test('Visible IME uses frame rather than optional visibleFrame for inset geometry',()=>{
 const input=make(true);input.window=input.window.replace('frame=[0,1400][1080,2400] visible=true','frame=[0,1400][1080,2400] visibleFrame=[0,2256][1080,2400] visible=true');
 assert.equal(androidMetrics(input).view_insets[3],1000);
});
test('Malformed optional visibleFrame remains rejected rather than hiding a missing source',()=>{
 const input=make();input.window=input.window.replace(' visible=false',' visibleFrame=[bad] visible=false');
 assert.throws(()=>androidMetrics(input),/Missing ime source/);
});
for (const [label,mutate] of [
  ['wrong focus',x=>({...x,window:x.window.replace('mCurrentFocus=Window{xyz u0 com.pawmate.pawmate_mobile/.MainActivity}','mCurrentFocus=Window{xyz u0 system/Keyboard}')})],
  ['wrong display',x=>({...x,size:'Physical size: 720x1280'})],
  ['missing inset',x=>({...x,window:x.window.replace('type=ime','type=unknown')})],
  ['missing density',x=>({...x,density:''})],
]) test(`Reject ${label}`,()=>assert.throws(()=>androidMetrics(mutate(make()))));
