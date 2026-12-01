import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, ref } from '../day113/reconcile.mjs';

const day = 'output-evidence/ui-v033-v034-runtime/day-122';
const firstRun = `${day}/closure-20261118-r61`;
const run = `${firstRun}-c1`;
const scripts = 'scripts/qa/day122-closure';
const raw = name => fs.readFileSync(path.join(ROOT, run, name), 'utf8');
const readRun = name => read(`${run}/${name}.json`);
const pin = name => ref(`${run}/${name}`);
const previous = ref(`${day}/health-hub-r60-20261118.json`);
assert.equal(previous.sha256, '08de1aac9bd378c02a698e8be1bf19730db45553a8edb34c6f9d1a28bb7e692d');
assert.deepEqual(read(previous.path).visual, { PASS: 97, FAIL: 7, CAPTURE_REQUIRED: 9 });
const firstTerminal = ref(`${firstRun}/terminal.json`);
const firstCommands = ref(`${firstRun}/commands.json`);
assert.equal(firstTerminal.sha256, '51fc8c9834c376cd0866ba8afc1087f5b70faf7e655b512431b8d0d85a76612c');
assert.equal(firstCommands.sha256, '7761a16394fba6c7417ea39fa9b99d0c96275086535853d434298754d2b4bb1c');
const original = read(firstTerminal.path);
assert.equal(original.cases_complete, 0);
assert.equal(original.cleanup.owned_stop.decision, 'PASS');
assert.match(original.cleanup.restore_error, /device offline/u);
const firstFrame = ref(`${firstRun}/ANDROID-DT-04-360x800-initial-top.png`);
assert.equal(firstFrame.bytes,0);
const terminal = readRun('terminal');
assert.equal(terminal.run_error, null);
for (const key of ['log_error', 'stop_error', 'restore_error']) assert.equal(terminal.cleanup[key], undefined);
for (const key of ['settings_restored', 'original_gate_unchanged', 'original_avd_unchanged']) {
  assert.equal(terminal.cleanup[key], true);
}
assert.equal(terminal.cleanup.owned_stop.decision, 'PASS');
assert.equal(terminal.cleanup.owned_stop.serial_absent, true);
assert.equal(terminal.cleanup.owned_stop.ports_absent, true);
const baseline = readRun('device-baseline');
const restore = readRun('restore-readback');
assert.equal(restore.restored, true);
assert.equal(restore.consecutive_matches, 2);
const stable = restore.samples.slice(-2);
assert.ok(stable.length === 2 && stable[0].elapsed_ms < stable[1].elapsed_ms && stable[1].elapsed_ms < 12000);
for (const sample of stable) {
  assert.deepEqual(sample.state, baseline);
  assert.deepEqual(sample.differences, []);
}
const buildFile = `${day}/closure-20261118-r61-build/apk.json`;
const build = read(buildFile);
const source = read(`${day}/closure-20261020-r4/baseline.json`).source;
assert.equal(source.length, 852);
for (const proof of [...source, build.apk, build.target, build.fixture_part, build.gate, build.source_copy, ...build.fixture]) {
  assert.deepEqual(ref(proof.path), proof);
}
const dispatch = readRun('dispatch');
assert.deepEqual(dispatch.apk, build.apk);
assert.deepEqual(dispatch.fixture, build.fixture);
assert.equal(dispatch.runner_sha, ref(`${scripts}/Invoke-RescueStateR61.ps1`).sha256);
assert.equal(dispatch.oracle_sha, ref(`${scripts}/RescueStateR61Oracle.ps1`).sha256);
assert.equal(dispatch.lifecycle_template_sha, ref(`${scripts}/Invoke-DiscussionR59Correction.ps1`).sha256);
assert.match(dispatch.lifecycle_sha, /^[a-f0-9]{64}$/u);
assert.equal(readRun('offline').accepted, true);
const installed = readRun('installed');
assert.equal(installed.api, 35);
assert.equal(installed.serial, 'emulator-5556');
assert.equal(installed.hash, build.apk.sha256);
assert.match(installed.device_digest, new RegExp(`^${build.apk.sha256}\\s+/.+/base\\.apk$`, 'u'));
const gate = read(build.gate.path);
assert.equal(gate.decision, 'BLOCKED');
assert.equal(gate.day123, 'NOT_STARTED');
const queue = read(`${day}/reconciliation-20261110-visual/next-queue.json`);
const log = raw('logcat-final.txt').split(/\r?\n/u);
const commands = readRun('commands');
const replay = readRun('selected-replay');
assert.deepEqual(replay.proofs.map(p=>p.id), ['ANDROID-DT-05-360x800','ANDROID-DT-05-390x844']);
const reviewed = new Map(process.argv.slice(2).map(arg => {
  const match = arg.match(/^(ANDROID-DT-0[45]-(?:360x800|390x844)-(?:initial-top|seek-\d+|after-action-\d+|return-top-\d+|persisted-\d+))=([a-f0-9]{64})$/u);
  assert.ok(match, 'Supply the reviewed original checkpoints as stage=sha256');
  return match.slice(1);
}));
assert.equal(reviewed.size, process.argv.length - 2, 'Duplicate stage review');
const used = new Set();
const results = [];
const unresolved = [];
const expectedDefects = {
  'ANDROID-DT-04-360x800':['D122-R61-COPY-01','D122-R61-COPY-02'],
  'ANDROID-DT-05-360x800':['D122-R61-COPY-01'],
};
function inside(bounds, container) {
  return Array.isArray(bounds) && bounds.length === 4 && bounds.every(Number.isInteger) &&
    bounds[0] < bounds[2] && bounds[1] < bounds[3] && bounds[0] > container[0] && bounds[1] > container[1] &&
    bounds[2] < container[2] && bounds[3] < container[3];
}
function hasState(landmarks, family) {
  const { collapse, expand, marker, close, name, detail } = landmarks;
  return family === 'DT-04' ? collapse?.full && !expand?.full && !marker?.selected :
    close?.full && name?.full && name.bounds[1] >= close.bounds[1] && name.bounds[3] <= close.bounds[3] &&
    name.label === 'LuLu' && detail?.full && detail.enabled && detail.clickable && detail.bounds[1] > close.bounds[3];
}
function png(name, w, h) {
  const bytes = fs.readFileSync(path.join(ROOT, run, name));
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [w, h]);
  return pin(name);
}
for (const [w, h] of [[360, 800], [390, 844]]) for (const family of ['DT-04', 'DT-05']) {
  const id = `ANDROID-${family}-${w}x${h}`;
  const archived = readRun(id);
  const recovered = replay.proofs.find(proof=>proof.id === id);
  if (recovered) {
    assert.equal(archived.first_failure,'Requested Rescue state not visible after action');
    assert.equal(recovered.row_sha256,pin(`${id}.json`).sha256);
    assert.equal(recovered.top_xml_sha256,pin(`${id}-${recovered.selected_top}.xml`).sha256);
    assert.equal(recovered.card_xml_sha256,pin(`${id}-${recovered.full_card}.xml`).sha256);
    assert.deepEqual([recovered.expected_case,recovered.legacy,recovered.candidate,recovered.wrong_case],
      ['LuLu','RED_MERGED_LABEL_MISSED','GREEN_COMMON_CARD_ANCESTRY','REJECTED']);
  }
  const row = recovered ? { ...archived, first_state:recovered.full_card,
    restored_top:recovered.selected_top,persisted_state:recovered.full_card } : archived;
  assert.equal(row.id, id);
  assert.deepEqual(row.dp, [w,h]);
  assert.deepEqual(row.physical, [w*3,h*3]);
  assert.equal(row.apk_sha256, build.apk.sha256);
  const historical = queue.capture_required.find(entry => entry.id === id);
  assert.equal(historical?.static_visual, 'CAPTURE_REQUIRED');
  const evidence = [pin(`${id}.json`), pin(`${id}-display.txt`)];
  const operative = recovered || (row.status === 'RESCUE_STATE_CAPTURED_REVIEW_REQUIRED' && !row.first_failure);
  if (!operative) {
    unresolved.push({ id, status: row.status, first_failure: row.first_failure ?? null, evidence });
    continue;
  }
  assert.ok(Number.isInteger(row.app_pid) && row.app_pid > 0);
  assert.equal(new Set(row.stages).size, row.stages.length);
  assert.equal(row.stages[0], 'initial-top');
  if (!recovered) assert.equal(row.stages.at(-1), row.persisted_state);
  const stages = new Map(row.stages.map(step => [step, readRun(`${id}-${step}-oracle`)]));
  const first = stages.get('initial-top'), restored = stages.get(row.restored_top);
  const state = stages.get(row.first_state), retained = stages.get(row.persisted_state);
  const before = stages.get(row.action.before);
  assert.ok(first && restored && state && retained && before);
  assert.ok(row.stages.indexOf(row.action.before) < row.stages.indexOf(row.first_state));
  if (recovered) assert.deepEqual(row.stages.slice(0,3), [recovered.initial,recovered.selected_top,recovered.full_card]);
  else assert.ok(row.stages.indexOf(row.first_state) <= row.stages.indexOf(row.restored_top));
  for (const key of ['heading','subtitle','report']) {
    assert.equal(first.landmarks[key].full, true);
    assert.equal(restored.landmarks[key].full, true);
    assert.deepEqual(restored.landmarks[key].bounds, first.landmarks[key].bounds);
  }
  if (family === 'DT-05') assert.ok(restored.landmarks.marker.full && restored.landmarks.marker.selected);
  if (recovered) {
    const card = recovered.card;
    assert.equal(card.name,'LuLu');
    assert.ok(inside(card.card,state.body) && inside(card.close,card.card) && inside(card.detail,card.card));
    assert.deepEqual(card.close,state.landmarks.close.bounds);
    assert.deepEqual(card.detail,state.landmarks.detail.bounds);
    assert.ok(state.landmarks.marker.selected && state.landmarks.detail.enabled && state.landmarks.detail.clickable);
  } else assert.ok(hasState(state.landmarks, family) && hasState(retained.landmarks, family));
  assert.equal(Object.keys(first.nav).join(','), 'Home,Vet,Health,Rescue,Profile');
  for (const proof of stages.values()) {
    assert.deepEqual(proof.nav, first.nav);
    assert.deepEqual(proof.body, first.body);
  }
  const label = family === 'DT-04' ? before.landmarks.expand : before.landmarks.marker;
  assert.ok(label.full && label.enabled && !label.selected && inside(label.bounds, before.body));
  assert.equal(row.action.label, label.label);
  assert.deepEqual(row.action.target, label.bounds);
  const [x,y] = row.action.point;
  assert.ok(x > label.bounds[0] && x < label.bounds[2] && y > label.bounds[1] && y < label.bounds[3]);
  const command = tag => commands.findIndex(c => c.argv?.includes(`${tag}:${id}`));
  const start = command('BEGIN'), end = command('END');
  assert.ok(start >= 0 && end > start);
  const interval = commands.slice(start, end);
  assert.equal(interval.filter(c => c.argv?.includes('force-stop')).length,1);
  assert.equal(interval.filter(c => c.argv?.includes('start') && c.argv?.includes('-W')).length,1);
  const inputs = interval.filter(c => c.argv?.[3] === 'input');
  assert.equal(inputs.length, row.stages.length - 1);
  for (const [i, c] of inputs.entries()) {
    assert.equal(c.exit_code,0);
    const [surface,type,...args] = c.argv.slice(4);
    assert.equal(surface,'touchscreen');
    const next = row.stages[i+1];
    if (next === 'after-action-0') {
      assert.equal(type,'tap');
      assert.equal(row.stages[i],row.action.before);
      assert.deepEqual(args.map(Number),[x,y]);
    } else {
      assert.equal(type,'swipe');
      const [x0,y0,x1,y1,ms] = args.map(Number);
      assert.ok(ms === 600 && x0 === x1 && x0 > w && x0 < w*2.5);
      assert.ok(inside([x0,Math.min(y0,y1),x0+1,Math.max(y0,y1)], first.body));
      assert.ok(next.startsWith('return-top-') ? y1>y0 : y1<y0);
    }
  }
  assert.equal(inputs.filter(c => c.argv?.[5] === 'tap').length,1);
  const marker = tag => log.findIndex(line => line.includes('D122_R61') && line.endsWith(`${tag}:${id}`));
  const a = marker('BEGIN'), b = marker('END');
  const seconds = line => Number(line.trim().split(/\s+/u)[0]);
  assert.ok(a >= 0 && b > a && seconds(log[a]) >= Number(raw(`${id}-clock-start.txt`)) - 0.001 &&
    seconds(log[b]) <= Number(raw(`${id}-clock-end.txt`)) + 0.001);
  assert.ok(!log.slice(a,b+1).some(line => /FATAL EXCEPTION|am_anr|ANR in |am_crash|E flutter.*(?:Exception|Error)|Force finishing.*pawmate/u.test(line)));
  for (const item of historical.evidence) assert.deepEqual(ref(item.path), item);
  const mustReview = new Set(['initial-top', row.action.before, row.first_state, row.restored_top, row.persisted_state]);
  if (![...mustReview].every(s => reviewed.has(`${id}-${s}`))) {
    unresolved.push({ id, status:'VISUAL_REVIEW_REQUIRED', evidence });
    continue;
  }
  for (const step of row.stages) {
    const name = `${id}-${step}`, image = png(`${name}.png`, w*3, h*3);
    if (reviewed.has(name)) { assert.equal(reviewed.get(name), image.sha256); used.add(name); }
    evidence.push(image, pin(`${name}.xml`), pin(`${name}-oracle.json`));
  }
  const defects=expectedDefects[id] ?? [];
  results.push({ id, static_visual:defects.length?'FAIL':'PASS', defects, changed_from:'CAPTURE_REQUIRED', acceptance:'NOT_ESTABLISHED',
    replay:recovered?{decision:recovered.candidate,legacy_failure:archived.first_failure}:null,
    native_interval:{begin:a,end:b,app_pid:row.app_pid,signals:0}, evidence, historical_endpoint_evidence:historical.evidence });
}
assert.equal(used.size,reviewed.size);
assert.equal(terminal.cases_complete,2);
assert.equal(results.length,4,'All four reviewed dispositions required');
const passCount=results.filter(row=>row.static_visual==='PASS').length;
const visual = {PASS:97 + passCount,FAIL:7 + results.length - passCount,CAPTURE_REQUIRED:9 - results.length};
const document = {status:'PARTIAL_NOT_DAY122_ACCEPTANCE',decision:gate.decision,day123:gate.day123,
  recorded_at:new Date().toISOString(),total_visual:113,visual,results,unresolved,source_count:source.length,previous,build:ref(buildFile),
  original_run:{verdict:'DATA_OR_ENV_FAILURE',restore:'NOT_VERIFIED_ON_DISCARDED_CLONE',evidence:[firstTerminal,firstCommands,firstFrame]},
  evidence:['dispatch.json','installed.json','commands.json','terminal.json','restore-readback.json','logcat-final.txt','selected-replay.json'].map(pin)};
fs.writeFileSync(path.join(ROOT,day,'rescue-state-r61-20261118.json'), `${JSON.stringify(document,null,2)}\n`, {flag:'wx'});
console.log(JSON.stringify({visual,reviewed:results.map(({id,static_visual})=>({id,static_visual})),unresolved}));
