import assert from 'node:assert/strict';

const gpsBudgetMs = 8000;

// Diagnostic only: an observation that is complete is not a permission PASS.
// All three timestamps below must share the Android device wall clock.
export function classifyServiceOff({events, offAt, observedThrough, platformStillOff}) {
  assert(Number.isFinite(offAt) && Number.isFinite(observedThrough));
  assert(Array.isArray(events));
  const first = events[0];
  assert(first?.at >= offAt && first.at <= observedThrough);
  assert(first.event === 'PHASE' && first.data?.phase === 'checkingService');
  assert.equal(first.data.request, 1);
  const request = events.filter(e => e.data?.request === 1);
  assert(request.every((e,i) => e.at <= observedThrough && e.at >= (request[i - 1]?.at ?? offAt)));
  if (!platformStillOff) return {decision:'PLATFORM_STATE_UNPROVEN'};
  const acquiring = request.find(e => e.event === 'PHASE' && e.data.phase === 'acquiringPosition');
  const terminal = request.find(e => e.event === 'ERROR' || e.event === 'GPS');
  const phases = {platform_off_to_service_check_ms:first.at - offAt,
    entered_acquiring:Boolean(acquiring), terminal_kind:terminal?.data.kind ?? terminal?.event ?? null};
  if (terminal && !acquiring && terminal.data.kind === 'serviceDisabled') {
    return {decision:'EXPECTED_OFF_ERROR_OBSERVED', ...phases};
  }
  if (terminal) return {decision:'UNEXPECTED_OFF_TERMINAL', ...phases};
  if (!acquiring) return {decision:'NO_ACQUISITION_OR_TERMINAL_OBSERVED', ...phases};
  const window = observedThrough - acquiring.at;
  return {decision:window < gpsBudgetMs ? 'OFF_ACQUISITION_TRUNCATED' : 'OFF_ACQUISITION_NO_TERMINAL',
    ...phases, acquisition_observation_ms:window, acquisition_budget_ms:gpsBudgetMs};
}
