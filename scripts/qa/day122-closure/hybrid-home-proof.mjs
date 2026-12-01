import assert from 'node:assert/strict';
import { exactTouchTarget, readCollectorTree, requireFocusEvent } from './passive-touch-oracle.mjs';

const CASE = 'TB-HOME-PET';
const MOCHI = 'Mochi, tình trạng KHỎE';
const BAP = 'Bắp, tình trạng KHỎE';

// Checks only focus/outcome correlation; recorder review, native input provenance,
// TalkBack service bracketing and cleanup remain independent acceptance gates.
export function verifyHomeFocusAndOutcome({ run, packageName, events, checkpoints, observations, q5PendingVideoReview=false }) {
  assert(run && packageName, 'Run and app package required');
  const readyEvents = events.filter(e => e.stage === 'READY');
  const [ready] = readyEvents;
  const finished = events.at(-1);
  assert(readyEvents.length === 1 && Number.isInteger(ready.pid) &&
    Number.isFinite(ready.device_uptime_ms) && Number.isFinite(finished?.device_uptime_ms) &&
    finished.stage === 'FINISHED' && finished.exit_code === 0 &&
    finished.cleanup_complete === true, 'Successful collector lifecycle required');
  assert(events.every(e => e.run_id === run && e.case_id === CASE && e.pid === ready.pid),
    'Events must belong to the same run/case/collector');

  const context = { run, caseId: CASE, packageName };
  let after = ready.device_uptime_ms;
  const focus = (name, label) => {
    const tree = readCollectorTree(checkpoints[name] ?? '', { ...context, after });
    const { node } = exactTouchTarget(tree, label, { packageName, focus: true });
    const window = Number(node['window-id']);
    assert(Number.isInteger(window) && window >= 0, 'Focused window identity required');
    requireFocusEvent(events, { label, packageName, before: after + 1, after: tree.uptime, window });
    after = tree.uptime;
    assert(after < finished.device_uptime_ms, 'Checkpoint must precede collector finish');
    return node;
  };

  focus('mochi', MOCHI);
  assert.equal(focus('bap', BAP).selected, 'false', 'Moving focus must not activate the second pet');
  focus('detail', 'Back');
  assert.equal(focus('returned', BAP).selected, 'true', 'Returning home must retain the selected pet');

  const expected = [
    ['home-first-pet-selected', '/pets', 'mochi'],
    ['second-pet-detail', '/pets/bap', 'bap'],
    ['home-retains-second-pet', '/pets', 'bap'],
  ];
  assert.equal(observations.length, q5PendingVideoReview ? 2 : expected.length,
    q5PendingVideoReview ? 'Exactly two app observations on Q5 path' : 'All three app observations are required');
  for (const [index, [stage, route, pet]] of expected.slice(0, observations.length).entries()) {
    const o = observations[index];
    assert(o.run === run && o.journey === CASE && o.sequence === index + 1 &&
      o.input_method === 'NONE_OBSERVER_ONLY' && o.foreground_route_current === true &&
      o.stage === stage && o.mounted_route === route && o.selected_pet_id === pet,
    `Unexpected passive observation: ${stage}`);
  }
  return { focusAndOutcome: q5PendingVideoReview ? 'XML_AND_FOCUS_VERIFIED_VIDEO_INTERVAL_REQUIRED' : 'VERIFIED', talkbackAcceptance: 'NOT_EVALUATED' };
}
