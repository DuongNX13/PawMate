import test from 'node:test';
import assert from 'node:assert/strict';
import {journeys, journeyPlan, rehearsalScope, validateJourneyCheckpoint, validateCompleteJourney} from './journey-contract.mjs';

const metrics = {physical: [860, 1864], dpr: 2, padding: [0, 48, 0, 68],
  view_padding: [0, 48, 0, 68], view_insets: [0, 0, 0, 0]};
// Synthetic header fixture only; no pixel, decoded-media or device acceptance claim.
function png() {
  const bytes = Buffer.alloc(33);
  Buffer.from('89504e470d0a1a0a', 'hex').copy(bytes);
  bytes.writeUInt32BE(860, 16); bytes.writeUInt32BE(1864, 20);
  return bytes;
}
function fixture(journey = 'TB-HEALTH', stage_index = 2) {
  const expected = {run: 'closure-local-journey-fixture', journey, rescue_case_id: 'qa-case',
    stage_index, width: 430, height: 932, font_scale: 1, apk_sha256: 'a'.repeat(64),
    source_fingerprint: 'b'.repeat(64), not_before: '2026-10-21T00:00:00Z', metrics};
  const plan = journeyPlan(journey, expected.rescue_case_id)[stage_index];
  const packet = {...expected, id: `ANDROID-REHEARSAL-${journey}-430x932`,
    sequence: stage_index + 1, stage: plan.stage, screen: plan.screen,
    mounted_route: plan.route, stage_overlay: plan.overlay, foreground_route_current: true,
    foreground_keys: plan.overlay ? [plan.screen] : [], visible_text: [],
    proof_scope: rehearsalScope, input_method: 'flutter_widget_test_api', talkback_acceptance: false,
    fixture_boundaries: 'QA_BACKEND_AUTH_MAP_FIXTURES_NOT_LIVE',
    view_metrics: structuredClone(metrics), physical: [...metrics.physical], dpr: metrics.dpr,
    native_ime_bottom: 0, at: '2026-10-21T00:00:01Z', host_capture_at: '2026-10-21T00:00:02Z'};
  return {packet, expected};
}

test('host catalog has seven families and 41 stage identities', () => {
  assert.equal(Object.keys(journeys).length, 7);
  assert.equal(Object.values(journeys).flat().length, 41);
  assert.throws(() => journeyPlan('unrecognized', 'qa-case'));
  assert.throws(() => journeyPlan('TB-RESCUE', '../untrusted'));
});
for (const id of Object.keys(journeys)) {
  test(`${id} all stage contracts accept matching synthetic metadata without acceptance`, () => {
    journeyPlan(id, 'qa-case').forEach((_, index) => {
      const {packet, expected} = fixture(id, index);
      const result = validateJourneyCheckpoint(packet, expected, png());
      assert.equal(result.native_acceptance, false);
      assert.equal(result.talkback_acceptance, false);
      assert.equal(result.visual_review, 'REQUIRED');
    });
  });
}
for (const [name, patch] of Object.entries({
  route: {mounted_route: '/wrong'}, covered: {foreground_route_current: false},
  overlay: {stage_overlay: false}, overlay_key: {foreground_keys: []},
  claimed_talkback: {talkback_acceptance: true}, method: {input_method: 'automated_native_gesture'},
  scope: {proof_scope: 'PASS'}, sequence: {sequence: 4}, stage: {stage: 'reminder-saved'},
  run: {run: 'closure-stale'}, source: {source_fingerprint: 'c'.repeat(64)},
  apk: {apk_sha256: 'c'.repeat(64)}, font: {font_scale: 2},
  metrics: {view_metrics: {...metrics, padding: [0, 0, 0, 0]}},
  physical: {physical: [1080, 2400]}, native_ime: {native_ime_bottom: 12},
  capture_time: {host_capture_at: '2026-10-21T01:00:00Z'},
  fixture_boundary: {fixture_boundaries: 'LIVE'},
})) {
  test(`journey packet rejects wrong ${name}`, () => {
    const {packet, expected} = fixture();
    assert.throws(() => validateJourneyCheckpoint({...packet, ...patch}, expected, png()));
  });
}
test('single checkpoint rejects missing PNG or wrong raster dimensions', () => {
  const {packet, expected} = fixture();
  assert.throws(() => validateJourneyCheckpoint(packet, expected));
  const wrong = png(); wrong.writeUInt32BE(360, 16);
  assert.throws(() => validateJourneyCheckpoint(packet, expected, wrong));
});
test('complete journey needs all distinct ordered stages and actual buffers', () => {
  const id = 'TB-AUTH';
  const fixtures = journeyPlan(id, 'qa-case').map((_, index) => fixture(id, index));
  const packets = fixtures.map(value => value.packet), pngs = fixtures.map(png);
  const expected = {...fixtures[0].expected, metrics_by_stage: fixtures.map(() => metrics)};
  assert.equal(validateCompleteJourney(packets, expected, pngs).transport_complete, true);
  assert.throws(() => validateCompleteJourney(packets.slice(1), expected, pngs));
  assert.throws(() => validateCompleteJourney(packets, expected, pngs.slice(1)));
  assert.throws(() => validateCompleteJourney(packets, expected, pngs.map(() => undefined)));
  assert.throws(() => validateCompleteJourney([packets[0], packets[0], ...packets.slice(2)], expected, pngs));
  assert.throws(() => validateCompleteJourney(packets, {...expected, metrics_by_stage: []}, pngs));
});
