import assert from 'node:assert/strict';
import {journeyPlan} from './journey-contract.mjs';

export const remainingTalkBack = Object.freeze([
  'TB-AUTH', 'TB-VET', 'TB-HEALTH', 'TB-NOTIFICATIONS', 'TB-RESCUE', 'TB-ADOPTION-CHAT',
]);
const nfc = text => typeof text === 'string' ? text.normalize('NFC') : null;
const same = (actual, target) => actual && (target.labels ?? [target.label]).map(nfc).includes(nfc(actual.label)) &&
  actual.package === target.package && actual.window === target.window;

export async function focusByRightSwipe(device, target, maxSwipes = 32) {
  assert(typeof nfc(target.label) === 'string' && target.package && Number.isInteger(target.window));
  assert(Number.isInteger(maxSwipes) && maxSwipes >= 1 && maxSwipes <= 40);
  for (let swipes = 0; swipes <= maxSwipes; swipes++) {
    const current = await device.focused();
    // 'viaCollector' asserts an actual accessibility event matches the tree;
    // neither input focus nor a guessed content description is enough.
    if (current?.viaCollector && same(current, target)) return current;
    if (swipes === maxSwipes) break;
    const dispatch = await device.swipeRight();
    await device.awaitFocusAdvance(dispatch);
  }
  throw new Error(`Accessibility focus not proven after ${maxSwipes} right swipes: ${target.label}`);
}

export async function activate(device, target, limit) {
  const focus = await focusByRightSwipe(device, target, limit);
  const receipt = await device.doubleTap(focus);
  const exact = {...target, label:focus.label, labels:[focus.label], node:focus.node??target.node};
  const action = await device.awaitAccessibilityAction(exact, receipt);
  assert(same(action, exact) && action.authority === 'ACCESSIBILITY_ACTION',
    `No matching accessibility action: ${target.label}`);
  return action;
}

export async function typeWithIme(device, field, value, keys) {
  assert(typeof value === 'string' && Array.isArray(keys));
  await activate(device, field);
  assert(await device.imeVisible(), 'Native IME did not open');
  let actual = await device.fieldValue(field);
  for (const key of keys) {
    const target = await device.imeKey(key.label);
    assert(target.ime === true, 'Key does not belong to the current Android IME window');
    await activate(device, target, key.maxSwipes);
    // Prediction is explicit, including shift/space/delete. Never log raw
    // credentials here; fixtures are synthetic and artifacts may redact values.
    const prior = actual;
    actual = await device.awaitFieldValue(field, key.after);
    assert.equal(actual, key.after, `IME outcome did not match action (${prior?.length ?? 0} chars before)`);
  }
  assert.equal(actual, value, 'IME final value differs from planned fixture');
}

export function validateMountedStage(observation, expected, identity, sequence) {
  assert.equal(observation.run, identity.run);
  assert.equal(observation.journey, identity.journey);
  assert.equal(observation.sequence, sequence);
  assert.equal(observation.stage, expected.stage);
  assert.equal(observation.screen, expected.screen);
  assert.equal(observation.mounted_route, expected.route);
  assert.equal(observation.foreground_route_current, true);
  assert.equal(observation.stage_overlay, expected.overlay);
  assert.equal(observation.input_method, 'NONE_OBSERVER_ONLY');
  assert.equal(observation.talkback_acceptance, false);
  assert.equal(observation.assertions_met, true, 'Matching a screen alone cannot prove a stage outcome');
}

export async function awaitStageReply({fetch, stage, recordPending, wait, now=Date.now, timeout=6500}) {
  const end=now()+timeout;
  let first;
  do {
    const reply=await fetch();
    if(!reply.pending_stage) return reply;
    assert.equal(reply.pending_stage,stage);
    assert.equal(reply.assertions_met,false);
    if(!first){first=reply;recordPending(reply);}
    if(now()>=end) break;
    await wait();
  } while(now()<end);
  throw new Error('Mount or fixture outcome did not become observable: '+stage+
    (first?.oracle_reason?': '+first.oracle_reason:''));
}

export function validateRecipe(journey, rescueId, recipe) {
  const plan = journeyPlan(journey, rescueId);
  assert.deepEqual(Object.keys(recipe), plan.map(x => x.stage), 'Recipe must cover the exact contract in order');
  const operations = new Set(['activate', 'type', 'fixture', 'dismiss']);
  for (const [index, {stage}] of plan.entries()) {
    const actions = recipe[stage];
    assert(Array.isArray(actions), `Missing operations: ${stage}`);
    if (index > 0) assert(actions.length > 0, `Empty transition: ${stage}`);
    for (const step of actions) {
      assert(operations.has(step.kind), `Unapproved input operation: ${step.kind}`);
      if (step.kind === 'fixture') assert(typeof step.fixture === 'string' && step.fixture.length);
      else if (step.kind === 'dismiss') assert(['ime', 'overlay'].includes(step.foreground));
      else assert(Boolean(typeof step.label === 'string' && step.label.length) !==
        Boolean(typeof step.key === 'string' && step.key.length),
        'Use one stable control identity');
      if (step.kind === 'type') assert(typeof step.value === 'string' &&
        ((Array.isArray(step.keys)) ||
          (typeof step.field === 'string' && ['append', 'replace'].includes(step.mode))));
      if (step.nativeHint!=null) assert(step.kind==='type' && typeof step.nativeHint==='string' && step.nativeHint.length);
    }
  }
  return plan;
}

export async function runTalkBackJourney({device, identity, recipe, rescueId, record, operator = false}) {
  const plan = validateRecipe(identity.journey, rescueId, recipe);
  let failure;
  try {
    await device.begin(identity);
    for (const [index, expected] of plan.entries()) {
      if (operator) {
        // A person performs the input; the device adapter only judges the evidence.
        const sequence = index + 1;
        const judged = await device.operatorStage({expected, steps: recipe[expected.stage], sequence, total: plan.length});
        validateMountedStage(judged.observation, expected, identity, sequence);
        record({stage: expected.stage, sequence, verdict: 'OBSERVED', observation: judged.observation, operator: judged.evidence});
        continue;
      }
      for (const step of recipe[expected.stage]) {
        if (step.kind === 'fixture') await device.fixture(step.fixture);
        else if (step.kind === 'dismiss') await device.dismiss(step.foreground);
        else {
          const target = await device.appTarget(step.label, step.key?.replace('{rescueId}', rescueId),step.nativeHint);
          if (step.kind === 'activate') await activate(device, target, step.maxSwipes);
          else if (step.keys) await typeWithIme(device, target, step.value, step.keys);
          else {
            await activate(device, target);
            assert(await device.imeVisible(), 'Real Android keyboard must be foreground');
            let expected = await device.fieldValue(step.field);
            if (step.mode === 'append') assert.equal(expected, '', 'Must start from an empty input');
            else for (const _ of [...expected]) {
              expected = [...expected].slice(0, -1).join('');
              await device.enterImeKey({field: step.field, operation: 'delete', expected});
            }
            for (const char of step.value) {
              expected += char;
              await device.enterImeKey({field: step.field, operation: 'type', char, expected});
            }
            assert.equal(await device.fieldValue(step.field), step.value, 'Unexpected IME value');
          }
        }
      }
      const sequence = index + 1;
      const observation = await device.awaitStage(expected, sequence);
      validateMountedStage(observation, expected, identity, sequence);
      record({stage: expected.stage, sequence, verdict: 'OBSERVED', observation});
    }
  } catch (error) { failure = error; record({kind: 'FIRST_FAILURE', message: error.message}); }
  // A case failure is not a batch failure; cleanup failure is different and
  // must stop the batch lest it contaminate the other cases.
  const terminal = await device.finish(identity);
  assert.equal(terminal.cleanup, 'PASS');
  if (failure) return {journey: identity.journey, decision: 'FAIL_HARNESS_PENDING_TRIAGE', firstFailure: failure.message};
  if (!(terminal.videoClosed && terminal.collectorClosed && terminal.nativeContactsVerified)) {
    return {journey: identity.journey, decision: 'FAIL_HARNESS_PENDING_TRIAGE',
      firstFailure: terminal.errors?.[0] ?? 'Incomplete capture evidence'};
  }
  return {journey: identity.journey, decision: 'MACHINE_ORACLES_MET_VISUAL_REVIEW_REQUIRED'};
}

export async function runTalkBackBatch({boot, stop, runOne, ids = remainingTalkBack}) {
  assert(ids.length > 0 && new Set(ids).size === ids.length && ids.every(x=>remainingTalkBack.includes(x)));
  const device = await boot();
  try {
    const outcomes = [];
    for (const id of ids) outcomes.push(await runOne(device, id));
    return outcomes;
  } finally { await stop(device); }
}
