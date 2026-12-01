import assert from 'node:assert/strict';
import {validateCheckpoint} from '../day122-r2/checkpoint-contract.mjs';

// Identity guards are transport proof, never semantic/visual acceptance.
export function validateOnboarding(request, expected, png, legacyIdentity = false) {
  validateCheckpoint(request, {...expected, families:['Onboarding'], stress:true}, png);
  if (!legacyIdentity) {
    assert.equal(request.screen, 'OnboardingScreen', 'Wrong screen identity');
    assert(request.visible_text.includes('Tiếp tục'), 'Missing Onboarding CTA');
    assert(!request.visible_text.includes('Cập nhật hồ sơ'), 'Next-test contamination');
    if (request.stage === 'end') {
      assert(request.native_ime_bottom > 0, 'Real IME required');
      assert(request.cta_hit_testable === true, 'CTA not actionable');
      assert(request.cta_bottom <= expected.height-request.native_ime_bottom+1, 'CTA below IME');
    }
  }
  return {identity_valid:true,visual_review:'REQUIRED',talkback:false};
}
