import test from 'node:test';
import assert from 'node:assert/strict';
import {validateOnboarding} from './checkpoint.mjs';
const expected={run:'onboarding-r3',width:320,height:568};
const sample=()=>({run:'onboarding-r3',sequence:1,id:'ANDROID-STRESS-Onboarding',stage:'top',physical:[960,1704],dpr:3,font_scale:2,screen:'OnboardingScreen',visible_text:['Tiếp tục']});
test('valid matching checkpoint is accepted as identity only',()=>assert.equal(validateOnboarding(sample(),expected).visual_review,'REQUIRED'));
test('known next-screen contamination is rejected',()=>assert.throws(()=>validateOnboarding({...sample(),screen:'PetEdit',visible_text:['Cập nhật hồ sơ']},expected)));
test('same screen field cannot hide wrong visible content',()=>assert.throws(()=>validateOnboarding({...sample(),visible_text:['Cập nhật hồ sơ']},expected)));
test('wrong run is rejected',()=>assert.throws(()=>validateOnboarding({...sample(),run:'old'},expected)));
test('fake IME cannot prove end state',()=>assert.throws(()=>validateOnboarding({...sample(),stage:'end',native_ime_bottom:0,cta_hit_testable:true,cta_bottom:100},expected)));
test('CTA below keyboard is rejected',()=>assert.throws(()=>validateOnboarding({...sample(),stage:'end',native_ime_bottom:250,cta_hit_testable:true,cta_bottom:400},expected)));
test('valid end state remains pending visual acceptance',()=>assert.equal(validateOnboarding({...sample(),stage:'end',native_ime_bottom:250,cta_hit_testable:true,cta_bottom:300},expected).visual_review,'REQUIRED'));
test('controlled restoration of old identity-only guard must be RED',()=>{
  const legacy=process.env.D122_MUTATE_IDENTITY==='1';
  assert.throws(()=>validateOnboarding({...sample(),screen:'PetEdit',visible_text:['Cập nhật hồ sơ']},expected,undefined,legacy));
});
