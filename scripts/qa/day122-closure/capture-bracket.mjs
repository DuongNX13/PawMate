import assert from 'node:assert/strict';

// Independent Android readbacks must bracket the PNG, not merely follow it.
// Even matching endpoints are bounded evidence, not continuous observation.
export function validateCaptureBracket(packet, before, after) {
  assert.deepEqual(before,packet.view_metrics,'Android metrics before PNG must match original Flutter packet');
  assert.deepEqual(after,before,'Android metrics changed across PNG capture');
  const stability=packet.capture_stability;
  assert(stability&&stability.stable_ms===200,'Missing stage stability contract');
  assert(Number.isFinite(stability.wait_ms)&&stability.wait_ms>=200&&stability.wait_ms<6000,'Invalid stability interval');
  assert.equal(stability.expected_ime,packet.journey==='TB-AUTH'?'hidden':'stable');
  if(packet.journey==='TB-AUTH')assert(before.view_insets.every(v=>v===0),'Auth base capture must dismiss IME');
  return {bracket_valid:true,native_acceptance:false,scope:'MATCHING_ENDPOINT_READBACK_NOT_CONTINUOUS_METRIC_OR_VISUAL_PROOF'};
}
