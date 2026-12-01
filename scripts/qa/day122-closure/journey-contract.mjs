// Host-side native-render rehearsal contract. Never a TalkBack acceptance oracle.
import assert from 'node:assert/strict';
import {validateClosureCheckpoint} from './checkpoint.mjs';

export const rehearsalScope = 'NATIVE_RENDER_WIDGET_ACTION_REHEARSAL_NOT_TALKBACK';
const target = (screen, route, overlay = false) => ({screen, route, overlay});
const group = (value, names) => names.map(stage => ({stage, ...value}));
const onboarding = target('OnboardingScreen', '/onboarding');
const register = target('RegisterScreen', '/auth/register');
const home = target('PetHomeScreen', '/pets');
const vetMap = target('VetMapScreen', '/vets/map');
const vetList = target('VetListScreen', '/vets/list');
const vetDetail = target('VetDetailScreen', '/vets/qa-clinic');
const calendar = target('ReminderCalendarScreen', '/health/reminders');
const editor = target('reminder-create-sheet-viewport', '/health/reminders', true);
const notifications = target('NotificationCenterScreen', '/notifications');
const rescue = target('RescueHomeScreen', '/rescue');
const chat = target('ShelterChatScreen', '/adoption/chat/qa-thread');

export const journeys = {
  'TB-AUTH': [
    ...group(onboarding, ['onboarding-empty', 'onboarding-validation']),
    ...group(register, ['register-empty-disabled', 'register-valid-enabled', 'register-error-retains-form']),
  ],
  'TB-HOME-PET': [
    ...group(home, ['home-first-pet-selected']),
    ...group(target('PetDetailScreen', '/pets/bap'), ['second-pet-detail']),
    ...group(home, ['home-retains-second-pet']),
  ],
  'TB-VET': [
    ...group(vetMap, ['vet-location-denied']),
    ...group(vetList, ['vet-manual-list-fallback']),
    ...group(vetDetail, ['vet-detail']),
    ...group(target('review-list-scroll', '/vets/qa-clinic', true), ['vet-review-sheet-empty']),
    ...group(vetDetail, ['vet-review-closed']),
    ...group(vetList, ['vet-back-to-list']),
    ...group(vetMap, ['vet-location-fixture-granted']),
  ],
  'TB-HEALTH': [
    ...group(target('HealthTimelineScreen', '/health'), ['health-timeline']),
    ...group(calendar, ['reminder-calendar']),
    ...group(editor, ['reminder-editor-empty', 'reminder-api-validation']),
    ...group(calendar, ['reminder-saved', 'reminder-cancel-no-write']),
  ],
  'TB-NOTIFICATIONS': [
    ...group(notifications, ['notifications-error', 'retry-empty']),
    ...group(target('NotificationPreferencesScreen', '/profile/notifications'), ['notification-settings']),
    ...group(notifications, ['settings-back', 'notifications-list']),
    ...group(calendar, ['notification-opens-calendar']),
  ],
  'TB-RESCUE': [
    ...group(rescue, ['home-collapsed', 'home-expanded', 'home-recollapsed', 'case-selected']),
    // Exact fixture ID is taken from the already reviewed Day119 fixture, not a live case.
    ...group(target('RescueCaseDetailScreen', '/rescue/__DAY119_CASE_ID__'), ['case-detail']),
    ...group(rescue, ['back-retains-selection', 'selection-cleared']),
  ],
  'TB-ADOPTION-CHAT': [
    ...group(target('AdoptionProfileScreen', '/adoption/qa-listing'), ['adoption-profile']),
    ...group(target('MyAdoptionRequestsScreen', '/adoption/requests'), ['my-adoption-requests']),
    ...group(chat, ['shelter-chat', 'chat-quick-reply-draft', 'chat-quick-reply-sent', 'chat-composed-message-sent']),
    ...group(target('AdoptionSwipeDeckScreen', '/adoption'), ['chat-back-to-adoption']),
  ],
};

export function journeyPlan(id, rescueCaseId) {
  assert(Object.hasOwn(journeys, id), 'Unknown journey');
  assert(typeof rescueCaseId === 'string' && /^[a-zA-Z0-9-]+$/.test(rescueCaseId), 'Pinned fixture ID required');
  return journeys[id].map(stage => ({...stage,
    route: stage.route.replace('__DAY119_CASE_ID__', rescueCaseId)}));
}

export function validateStageMetadata(packet, planned, journey, metrics) {
  assert.equal(packet.proof_scope, rehearsalScope);
  assert.equal(packet.input_method, 'flutter_widget_test_api');
  assert.equal(packet.talkback_acceptance, false, 'Widget APIs cannot certify TalkBack');
  assert.equal(packet.journey, journey);
  assert.equal(packet.stage, planned.stage);
  assert.equal(packet.screen, planned.screen);
  assert.equal(packet.mounted_route, planned.route, 'Wrong mounted route');
  assert.equal(packet.foreground_route_current, true, 'Covered route');
  assert.equal(packet.stage_overlay, planned.overlay);
  assert.deepEqual(packet.foreground_keys, planned.overlay ? [planned.screen] : []);
  for (const field of ['physical', 'padding', 'view_padding', 'view_insets']) {
    const length = field === 'physical' ? 2 : 4;
    assert(Array.isArray(metrics[field]) && metrics[field].length === length);
    assert(metrics[field].every(Number.isFinite));
  }
  assert(Number.isFinite(metrics.dpr) && metrics.dpr > 0);
  assert.deepEqual(packet.view_metrics, metrics, 'Metrics must match independent checkpoint readback');
  return {stage_metadata_valid: true, talkback_acceptance: false};
}

export function validateJourneyCheckpoint(packet, expected, png) {
  assert(Buffer.isBuffer(png), 'Native-render checkpoint requires PNG bytes');
  assert.equal(packet.fixture_boundaries, 'QA_BACKEND_AUTH_MAP_FIXTURES_NOT_LIVE');
  const plan = journeyPlan(expected.journey, expected.rescue_case_id);
  assert(Number.isInteger(expected.stage_index) && expected.stage_index >= 0 && expected.stage_index < plan.length);
  const planned = plan[expected.stage_index];
  assert.equal(packet.sequence, expected.stage_index + 1, 'Wrong stage sequence');
  validateStageMetadata(packet, planned, expected.journey, expected.metrics);
  assert.deepEqual(packet.physical, expected.metrics.physical);
  assert.equal(packet.dpr, expected.metrics.dpr);
  assert.equal(packet.native_ime_bottom, expected.metrics.view_insets[3] / expected.metrics.dpr);
  const result = validateClosureCheckpoint(packet, {...expected,
    id: `ANDROID-REHEARSAL-${expected.journey}-${expected.width}x${expected.height}`,
    screen: planned.screen, stage: planned.stage,
    required_keys: planned.overlay ? [planned.screen] : []}, png);
  return {...result, stage_metadata_valid: true, talkback_acceptance: false};
}

export function validateCompleteJourney(packets, expected, pngs) {
  const plan = journeyPlan(expected.journey, expected.rescue_case_id);
  assert(Array.isArray(expected.metrics_by_stage) && expected.metrics_by_stage.length === plan.length,
    'Independent metrics readback required for each stage');
  assert.equal(packets.length, plan.length, 'Incomplete journey');
  assert.equal(pngs.length, plan.length, 'Missing native PNG');
  assert(pngs.every(Buffer.isBuffer), 'Every checkpoint needs actual PNG bytes');
  packets.forEach((packet, stage_index) => validateJourneyCheckpoint(packet,
    {...expected, stage_index, metrics: expected.metrics_by_stage[stage_index]}, pngs[stage_index]));
  return {transport_complete: true, visual_review: 'REQUIRED', native_acceptance: false, talkback_acceptance: false};
}
