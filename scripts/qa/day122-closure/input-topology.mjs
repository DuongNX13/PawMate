import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {selectDirectTouchDevice, summarizeTouchObservation} from './touch-witness.mjs';

const adbPath = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const nodePattern = /^\/dev\/input\/event\d{1,3}$/;

// Keep only paths, local numeric IDs, input source masks and capability booleans.
// In particular, do not persist identifiers, names, dispatcher queues or axis values.
export function mapInputTopology(input, inventory) {
  const sections = /^Event Hub State:\s*\n([\s\S]*?)^Input Reader State[^\r\n]*:\r?\n([\s\S]*?)^Input Dispatcher State\b/m.exec(input);
  assert(sections, 'Missing Android input sections');
  const [, hubText, readerText] = sections;
  const hubs = [...hubText.matchAll(/^ {4}(-?\d+): [^\r\n]*(?:\r?\n(?!(?: {4}-?\d+:))[^\r\n]*)*/gm)]
    .map(([block, id]) => ({id:Number(id), node:/^\s*Path: (\/dev\/input\/event\d{1,3})\s*$/m.exec(block)?.[1] ?? null}));
  const readers = [...readerText.matchAll(/^ {2}Device (-?\d+): [^\r\n]*(?:\r?\n(?!(?: {2}Device -?\d+:))[^\r\n]*)*/gm)]
    .map(([block, id]) => ({id:Number(id), hubIds:(/^\s*EventHub Devices: \[([\d\s-]*)\]/m.exec(block)?.[1].match(/-?\d+/g) ?? []).map(Number),
      sourceMask:/^\s*Sources: (0x[0-9a-f]{1,8})\s*$/im.exec(block)?.[1] ?? null,
      touchScreen:/^\s*DeviceType: TOUCH_SCREEN\s*$/m.test(block),
      hasTouchAxes:/^\s*RawTouchAxes:/m.test(block)}));
  const devices = inventory.split(/(?=^add device )/m).flatMap(block => {
    const node = /^add device \d+: (\/dev\/input\/event\d{1,3})\s*$/m.exec(block)?.[1];
    return node ? [{node, direct:/\bINPUT_PROP_DIRECT\b/.test(block), mtX:/\bABS_MT_POSITION_X\b/.test(block),
      mtY:/\bABS_MT_POSITION_Y\b/.test(block), tracking:/\bABS_MT_TRACKING_ID\b/.test(block)}] : [];
  });
  const screens = readers.filter(({sourceMask, touchScreen, hasTouchAxes}) => (Number(sourceMask) & 0x1002) === 0x1002 && (touchScreen || hasTouchAxes));
  let bound = null;
  if (screens.length === 1 && screens[0].hubIds.length === 1 && !/permission denied|could not open|could not get|no such file/i.test(inventory)) {
    const [screen] = screens;
    const [hubId] = screen.hubIds;
    const paths = hubs.filter(h => h.id === hubId && h.node);
    const matching = devices.filter(d => paths.length === 1 && d.node === paths[0].node && d.mtX && d.mtY && d.tracking);
    if (matching.length === 1) bound = {readerId:screen.id, hubId, ...matching[0]};
  }
  return {status:bound ? 'TOUCH_DEVICE_BOUND' : 'TOUCH_DEVICE_UNRESOLVED', hubs, readers, devices, bound};
}

function probe(serial) {
  assert.equal(serial, 'emulator-5556');
  const adb = (...args) => spawnSync(adbPath, ['-s', serial, ...args],
    {encoding:'utf8', windowsHide:true, timeout:10000, maxBuffer:1_024_000});
  const state = adb('shell', 'dumpsys', 'input');
  const inventory = adb('shell', 'getevent', '-lp');
  const result = {dumpsys_exit:state.status, getevent_exit:inventory.status, talkback_acceptance:false};
  try {
    assert(!state.error && !inventory.error && state.status === 0 && inventory.status === 0 &&
      !state.stderr?.trim() && !inventory.stderr?.trim(), 'Read-only inventory failed');
    const topology = mapInputTopology(state.stdout, inventory.stdout);
    let oldSelector = null;
    try { oldSelector = selectDirectTouchDevice(inventory.stdout); } catch { /* R79 matcher rejected this inventory. */ }
    Object.assign(result, {...topology, r79_selector:oldSelector});
    if (topology.bound) {
      assert(nodePattern.test(topology.bound.node));
      const observation = adb('shell', 'timeout', '3', 'getevent', '-lt', topology.bound.node);
      result.observation_exit = observation.status;
      assert(!observation.error, 'Bounded observation did not finish');
      result.observation = summarizeTouchObservation({exitCode:observation.status, stderr:observation.stderr, stdout:observation.stdout});
    }
  } catch (error) {
    return {...result, status:'CAPABILITY_PROBE_FAILED', reason:error.message};
  }
  return result;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  assert.deepEqual(process.argv.slice(2), ['--probe', 'emulator-5556']);
  const evidence = probe('emulator-5556');
  console.log(JSON.stringify(evidence));
  if (evidence.status === 'CAPABILITY_PROBE_FAILED') process.exitCode = 2;
}
