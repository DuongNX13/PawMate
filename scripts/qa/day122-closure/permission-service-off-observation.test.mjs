import assert from 'node:assert/strict';
import test from 'node:test';
import {classifyServiceOff} from './permission-service-off-observation.mjs';

const input = {offAt:0, observedThrough:3500, platformStillOff:true, events:[
  {at:100, event:'PHASE', data:{request:1,phase:'checkingService'}},
  {at:500, event:'PHASE', data:{request:1,phase:'acquiringPosition'}},
]};

test('Truncation is not a product terminal failure or a PASS', () =>
  assert.deepEqual(classifyServiceOff(input), {
    decision:'OFF_ACQUISITION_TRUNCATED', platform_off_to_service_check_ms:100,
    entered_acquiring:true, terminal_kind:null, acquisition_observation_ms:3000, acquisition_budget_ms:8000,
  }));

test('Bound includes acquisition at exactly 8000 ms', () => {
  assert.equal(classifyServiceOff({...input,observedThrough:8499}).decision,'OFF_ACQUISITION_TRUNCATED');
  assert.equal(classifyServiceOff({...input,observedThrough:8500}).decision,'OFF_ACQUISITION_NO_TERMINAL');
});

test('Expected immediate OFF error differs from late OFF error and timeout', () => {
  const error = {at:800,event:'ERROR',data:{request:1,kind:'serviceDisabled'}};
  assert.equal(classifyServiceOff({...input,events:[input.events[0],error]}).decision,'EXPECTED_OFF_ERROR_OBSERVED');
  assert.equal(classifyServiceOff({...input,events:[...input.events,error]}).decision,'UNEXPECTED_OFF_TERMINAL');
  assert.equal(classifyServiceOff({...input,events:[...input.events,{...error,data:{request:1,kind:'timeout'}}]}).terminal_kind,'timeout');
});

test('Require observed platform state and ignore a different request terminal', () => {
  assert.equal(classifyServiceOff({...input,platformStillOff:false}).decision,'PLATFORM_STATE_UNPROVEN');
  assert.equal(classifyServiceOff({...input,events:[...input.events,{
    at:800,event:'ERROR',data:{request:2,kind:'serviceDisabled'},
  }]}).decision,'OFF_ACQUISITION_TRUNCATED');
});

test('Reject a trace outside the supplied observation clock or without initial phase', () => {
  assert.throws(() => classifyServiceOff({...input,observedThrough:400}));
  assert.throws(() => classifyServiceOff({...input,offAt:101}));
  assert.throws(() => classifyServiceOff({...input,events:[input.events[1]]}));
});
