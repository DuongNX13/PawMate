import assert from 'node:assert/strict';

const fixture = (event, expected, tolerance) => {
  for (const axis of ['latitude', 'longitude']) {
    assert(Number.isFinite(event.data[axis]), 'Coordinates must be numeric');
    assert(Math.abs(event.data[axis] - expected[axis]) <= tolerance, 'Coordinate fixture mismatch');
  }
};

export function parsePermissionServiceTrace(log, pid) {
  assert(Number.isSafeInteger(pid) && pid > 0, 'Pinned launcher PID is required');
  const pattern = new RegExp(
    String.raw`^(\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d+)\s+${pid}\s+\d+\s+I\s+flutter\s*:\s+D122_PERMISSION_([A-Z]+) (\{[^\r\n]+\})\r?$`, 'gm',
  );
  return [...log.matchAll(pattern)].map(([, at, event, data]) => ({at, event, data: JSON.parse(data)}));
}

export function validatePermissionServiceRecovery({log, pid, manual, injected}) {
  const events = parsePermissionServiceTrace(log, pid);
  assert.deepEqual(events.map(x => x.event),
    ['PHASE', 'ERROR', 'CONFIRMED', 'PHASE', 'PHASE', 'GPS', 'CONFIRMED'],
    'Expected OFF error, one manual commit, then ON GPS and one new commit');
  assert.deepEqual(events[0].data, {request:1, phase:'checkingService'});
  assert.deepEqual(events[1].data, {request:1, kind:'serviceDisabled'});
  fixture(events[2], manual, 0.000001);
  assert.deepEqual(events[3].data, {request:1, phase:'checkingService'});
  assert.deepEqual(events[4].data, {request:1, phase:'acquiringPosition'});
  const gps = events[5].data;
  assert(gps.request === 1 && Number.isFinite(gps.acquisition_ms) &&
    gps.acquisition_ms >= 0 && gps.acquisition_ms <= 8000, 'Recovery GPS exceeded acquisition contract');
  fixture(events[5], injected, 0.001);
  fixture(events[6], gps, 0.000001);
  assert(Math.abs(manual.latitude - injected.latitude) > 0.01 &&
    Math.abs(manual.longitude - injected.longitude) > 0.01, 'Manual and recovery fixtures must be distinguishable');
  return {service_disabled:true, manual_confirmed:events[2].data, gps, recovery_confirmed:events[6].data};
}
