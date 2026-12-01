import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {admission, androidDevice} from './talkback-device.mjs';
import {runTalkBackBatch, runTalkBackJourney, validateRecipe} from './talkback-journey-runner.mjs';
import {talkBackRecipes} from './talkback-journey-recipes.mjs';

// Shortest journeys first so a person sees progress early; AUTH types the most.
const ORDER = ['TB-NOTIFICATIONS', 'TB-HEALTH', 'TB-VET', 'TB-RESCUE', 'TB-ADOPTION-CHAT', 'TB-AUTH'];
const [mode, run, output, build, cases] = process.argv.slice(2);
assert(['--check', '--run-owned'].includes(mode) && /^closure-e3-\d{8}-[a-z0-9]+$/.test(run ?? ''));
const ids = cases ? cases.split(',') : ORDER;
assert(new Set(ids).size === ids.length && ids.every(id => ORDER.includes(id)), 'Unknown or repeated journey');
const artifact = admission(output, build);
const rescueId = '11111111-1111-4111-8111-111111111111';
const plan = Object.fromEntries(ids.map(id => [id, validateRecipe(id, rescueId, talkBackRecipes[id])]));

if (mode === '--check') {
  console.log(JSON.stringify({decision: 'LOCAL_ADMISSION_ONLY', lane: 'OPERATOR', cases: ids,
    stageCount: Object.values(plan).flat().length, apk: artifact.builds.apk.sha256}));
} else {
  const owner = JSON.parse(fs.readFileSync(path.join(output, 'owner.json'), 'utf8').replace(/^﻿/, ''));
  assert.equal(owner.serial, 'emulator-5556');
  assert(owner.args.includes('-read-only') && owner.args.includes('-no-snapshot-save') &&
    owner.args.includes('-no-snapshot-load') && owner.args.some(a => a.includes(run)));
  const offline = JSON.parse(fs.readFileSync(path.join(output, 'offline.json'), 'utf8'));
  assert(offline.accepted && offline.consecutive_ready === 2);
  const append = (file, value) => fs.appendFileSync(path.join(output, file), JSON.stringify(value) + '\n');
  const device = androidDevice(artifact, {operator: true});
  const outcomes = await runTalkBackBatch({boot: () => device, stop: () => {}, ids, runOne: async (d, journey) => {
    const identity = {run: run + '-' + journey.toLowerCase(), journey, rescueId};
    console.log(`\n=========== ${journey}: chuẩn bị app, vui lòng đợi ===========`);
    const result = await runTalkBackJourney({device: d, identity, recipe: talkBackRecipes[journey], rescueId, operator: true,
      record: entry => append('observations.jsonl', {...identity, ...entry})});
    append('outcomes.jsonl', result);
    console.log(JSON.stringify(result));
    return result;
  }});
  fs.writeFileSync(path.join(output, 'batch-result.json'), JSON.stringify({lane: 'OPERATOR', outcomes,
    talkback_acceptance: false, scope: 'Native capture requires evidence/visual review'}, null, 2) + '\n', {flag: 'wx'});
}
