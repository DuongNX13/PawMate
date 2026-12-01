import assert from 'node:assert/strict';
import {validateCheckpoint as legacyCheckpoint} from '../day122-r2/checkpoint-contract.mjs';

const nfc = value => String(value).normalize('NFC');
const hash = value => assert.match(value, /^[a-f0-9]{64}$/);

// Transport/identity only. A valid packet still needs raw visual review.
export function validateClosureCheckpoint(packet, expected, png) {
  for (const field of ['run', 'id', 'screen', 'stage', 'apk_sha256', 'source_fingerprint']) {
    assert.equal(packet[field], expected[field], `Wrong ${field}`);
  }
  hash(packet.apk_sha256); hash(packet.source_fingerprint);
  assert(Number.isInteger(packet.sequence) && packet.sequence > 0);
  assert.equal(packet.font_scale, expected.font_scale);
  assert(Array.isArray(packet.physical) && packet.physical.length === 2);
  assert(Number.isFinite(packet.dpr) && packet.dpr > 0);
  assert(Math.abs(packet.physical[0] / packet.dpr - expected.width) < .1);
  assert(Math.abs(packet.physical[1] / packet.dpr - expected.height) < .1);
  const requested = Date.parse(packet.at), captured = Date.parse(packet.host_capture_at);
  assert(Number.isFinite(requested) && Number.isFinite(captured));
  assert(requested >= Date.parse(expected.not_before), 'Stale checkpoint');
  assert(captured >= requested && captured - requested <= 15000, 'Capture outside checkpoint interval');
  assert(Array.isArray(packet.foreground_keys), 'Missing foreground identity');
  for (const key of expected.required_keys ?? []) {
    assert(packet.foreground_keys.includes(key), `Missing foreground key ${key}`);
  }
  assert(Array.isArray(packet.visible_text));
  const texts = packet.visible_text.map(nfc);
  for (const text of expected.required_text ?? []) {
    assert(texts.includes(nfc(text)), `Missing screen text ${text}`);
  }
  if (png) {
    assert(png.length >= 33 && png.subarray(0, 8).toString('hex') === '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), packet.physical[0]);
    assert.equal(png.readUInt32BE(20), packet.physical[1]);
  }
  return {identity_valid: true, visual_review: 'REQUIRED', native_acceptance: false};
}

// Explicit counterfactual only: reproduces the old label/metrics-only guard.
export function validateLegacyReportPacket(packet) {
  return legacyCheckpoint(packet, {
    run: packet.run, families: ['DT-08'], width: 360, height: 800,
  });
}

export function validateNativeAction(action, expected) {
  for (const field of ['run', 'case_id', 'action_id', 'apk_sha256', 'source_fingerprint', 'driver_sha256']) {
    assert.equal(action[field], expected[field], `Wrong action ${field}`);
  }
  assert.equal(action.input_method, 'automated_native_gesture');
  hash(action.driver_sha256);
  assert(action.raw_driver_evidence && action.before_xml && action.after_xml);
  assert.equal(action.collector_exit, 0);
  assert(action.device_end_ms >= action.device_start_ms);
  assert(action.video.first_frame_ms <= action.device_start_ms);
  assert(action.video.last_frame_ms >= action.device_end_ms);
  assert.equal(action.video.decoded, true);
  assert.equal(action.service_before.bound, true);
  assert.equal(action.service_after.bound, true);
  assert.equal(action.service_before.touch_exploration, true);
  assert.equal(action.service_after.touch_exploration, true);
  const focused = action.focus_events.some(event =>
    event.type === 'TYPE_VIEW_ACCESSIBILITY_FOCUSED' &&
    event.device_ms >= action.device_start_ms && event.device_ms <= action.device_end_ms &&
    event.package === expected.package && event.window === expected.window &&
    nfc(event.label) === nfc(expected.label));
  assert(focused, 'No matching accessibility focus event');
  assert.equal(action.target_obscured, false);
  assert.deepEqual(action.actual_outcome, expected.outcome, 'Missing or wrong behavioral outcome');
  return {action_contract_valid: true, artifact_review: 'REQUIRED'};
}

export function validateDiagnostics(log, expected) {
  assert.equal(log.run, expected.run);
  assert.equal(log.case_id, expected.case_id);
  assert.equal(log.device, expected.device);
  assert(log.first_device_ms <= expected.start_ms && log.last_device_ms >= expected.end_ms, 'Log interval gap');
  assert.equal(log.writer_exit, 0);
  assert.deepEqual(log.unresolved_critical_errors, []);
  return true;
}

export function validateCleanup(cleanup, snapshot) {
  assert.equal(cleanup.device_readback, true);
  assert.deepEqual(cleanup.settings_after, snapshot.settings);
  assert.deepEqual(cleanup.permissions_after, snapshot.permissions);
  assert.deepEqual(cleanup.network_after, snapshot.network);
  assert.deepEqual(cleanup.owned_processes_remaining, []);
  assert.equal(cleanup.avd_hash_after, snapshot.avd_hash);
  assert.equal(cleanup.source_fingerprint_after, snapshot.source_fingerprint);
  return true;
}
