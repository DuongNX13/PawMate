import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyHomeFocusAndOutcome } from './hybrid-home-proof.mjs';

const packageName = 'com.pawmate.pawmate_mobile';
const mochi = 'Mochi, tình trạng KHỎE';
const bap = 'Bắp, tình trạng KHỎE';
const journey = 'TB-HOME-PET';
function fixture() {
  const run = 'synthetic-unit-proof';
  const base = { run_id: run, case_id: journey, pid: 13 };
  const target = (label, timestamp, selected = false) =>
    `<hierarchy run-id="${run}" case-id="${journey}" capture-start-uptime-ms="${timestamp}">` +
    `<node package="${packageName}" content-desc="${label}" visible="true" enabled="true" ` +
    `accessibility-focused="true" window-id="2" bounds="[10,10][40,40]" selected="${selected}"/></hierarchy>`;
  const focus = (label, event_time) => ({ ...base, stage: 'EVENT', event_time,
    type: 'TYPE_VIEW_ACCESSIBILITY_FOCUSED', package: packageName, source: { label, window_id: 2 } });
  return { run, packageName,
    events: [{ ...base, stage: 'READY', device_uptime_ms: 100 }, focus(mochi, 110), focus(bap, 130),
      focus('Back', 150), focus(bap, 170), { ...base, stage: 'FINISHED', device_uptime_ms: 190,
        exit_code: 0, cleanup_complete: true }],
    checkpoints: { mochi: target(mochi, 120, true), bap: target(bap, 140),
      detail: target('Back', 160), returned: target(bap, 180, true) },
    observations: [
      ['home-first-pet-selected', '/pets', 'mochi'], ['second-pet-detail', '/pets/bap', 'bap'],
      ['home-retains-second-pet', '/pets', 'bap'],
    ].map(([stage, mounted_route, selected_pet_id], i) => ({ run, journey, stage, mounted_route,
      selected_pet_id, sequence: i + 1, input_method: 'NONE_OBSERVER_ONLY', foreground_route_current: true })),
  };
}

test('coherent synthetic fixture validates correlation only, not native acceptance', () => {
  assert.deepEqual(verifyHomeFocusAndOutcome(fixture()), {
    focusAndOutcome: 'VERIFIED', talkbackAcceptance: 'NOT_EVALUATED',
  });
});

test('rejects sealed R26: successful collector and touching screen did not focus Mochi', () => {
  const root = new URL('../../../output-evidence/ui-v033-v034-runtime/day-122/closure-20261110-r26/native/', import.meta.url);
  const read = name => readFileSync(new URL(name, root), 'utf8');
  const events = read('collector-failure/screen.xml.events.jsonl').trim().split(/\r?\n/).map(s => JSON.parse(s));
  assert.equal(events.at(-1).exit_code, 0);
  assert(events.some(e => e.type === 'TYPE_TOUCH_INTERACTION_START'));
  assert(!events.some(e => e.type === 'TYPE_VIEW_ACCESSIBILITY_FOCUSED' && e.source?.label === mochi));
  assert.throws(() => verifyHomeFocusAndOutcome({ run: 'closure-r26-home-pet', packageName,
    events, checkpoints: { mochi: read('home-explore-mochi.before.xml') },
    observations: [JSON.parse(read('observation-1.json'))],
  }), /Input focus is not accessibility focus/);
});

for (const [name, alter, error] of [
  ['input focus substituted', o => o.checkpoints.bap = o.checkpoints.bap.replace('accessibility-focused="true"', 'focused="true"'), /not accessibility focus/],
  ['missing focus event', o => o.events.splice(2, 1), /focus event required/],
  ['stale focus event', o => o.events[2].event_time = 110, /focus event required/],
  ['wrong window', o => o.events[2].source.window_id = 3, /focus event required/],
  ['wrong PID', o => o.events[2].pid = 99, /same run\/case\/collector/],
  ['collector failure', o => o.events.at(-1).exit_code = 1, /collector lifecycle/],
  ['focus activates pet', o => o.checkpoints.bap = o.checkpoints.bap.replace('selected="false"', 'selected="true"'), /must not activate/],
  ['wrong detail', o => o.observations[1].mounted_route = '/pets/mochi', /Unexpected passive observation/],
  ['selection lost', o => o.checkpoints.returned = o.checkpoints.returned.replace('selected="true"', 'selected="false"'), /retain the selected pet/],
  ['no app result', o => o.observations.pop(), /All three app observations/],
]) {
  test(`rejects ${name}`, () => {
    const input = fixture();
    alter(input);
    assert.throws(() => verifyHomeFocusAndOutcome(input), error);
  });
}
