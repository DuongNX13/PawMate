import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCaptureBracket} from './capture-bracket.mjs';
const metrics={physical:[1080,2400],dpr:3,padding:[0,136,0,72],view_padding:[0,136,0,72],view_insets:[0,0,0,0]};
const packet=()=>({journey:'TB-AUTH',view_metrics:structuredClone(metrics),capture_stability:{expected_ime:'hidden',stable_ms:200,wait_ms:250}});
test('matching before/after readbacks remain local-only proof',()=>assert.equal(validateCaptureBracket(packet(),metrics,metrics).native_acceptance,false));
test('pre-PNG mismatch cannot hide behind a matching later readback',()=>{
 const before={...metrics,view_insets:[0,0,0,909]};
 // Counterfactual restores the actual pre-fix after-only comparison.
 assert.deepEqual(packet().view_metrics,metrics);
 assert.throws(()=>validateCaptureBracket(packet(),before,metrics),/before PNG/);
});
test('post-PNG transition is rejected',()=>assert.throws(()=>validateCaptureBracket(packet(),metrics,{...metrics,view_insets:[0,0,0,909]}),/changed across/));
for(const [name,stability] of Object.entries({missing:null,short:{expected_ime:'hidden',stable_ms:200,wait_ms:0},unbounded:{expected_ime:'hidden',stable_ms:200,wait_ms:6000},wrong:{expected_ime:'stable',stable_ms:200,wait_ms:250}}))
 test(`reject ${name} stage stability`,()=>assert.throws(()=>validateCaptureBracket({...packet(),capture_stability:stability},metrics,metrics)));
test('chat can preserve stable nonzero IME but Auth cannot',()=>{
 const visible={...metrics,view_insets:[0,0,0,909]};
 assert.throws(()=>validateCaptureBracket({...packet(),view_metrics:visible},visible,visible),/dismiss IME/);
 const chat={...packet(),journey:'TB-ADOPTION-CHAT',view_metrics:visible,capture_stability:{expected_ime:'stable',stable_ms:200,wait_ms:250}};
 assert.equal(validateCaptureBracket(chat,visible,visible).bracket_valid,true);
});
