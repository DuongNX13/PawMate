import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mapInputTopology} from './input-topology.mjs';
import {summarizeTouchObservation} from './touch-witness.mjs';

const adbPath = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const primaryDisplayId = 0;

// Android 15 prints mode and viewport in the per-device touch mapper. Using
// these avoids treating every configured TOUCH_SCREEN as an active display.
export function mapPrimaryTouch(input, inventory) {
  const {hubs, devices} = mapInputTopology(input, inventory);
  const section = /^Input Reader State[^\r\n]*:\r?\n([\s\S]*?)^Input Dispatcher State\b/m.exec(input)?.[1];
  assert(section, 'Input Reader State unavailable');
  const metadata = [];
  for (const block of section.split(/(?=^ {2}Device -?\d+: )/m)) {
    const reader = /^ {2}Device (-?\d+): /m.exec(block);
    if (!reader) continue;
    const ids = (/^\s*EventHub Devices: \[([\d\s-]*)\]/m.exec(block)?.[1].match(/-?\d+/g) ?? []).map(Number);
    const mappers = block.split(/(?=^ {4}[^\r\n]*Mapper[^\r\n]*:\s*$)/m).slice(1);
    for (const mapper of mappers) {
      const entry = /^ {4}Touch Input Mapper \(mode - (DIRECT|DISABLED|POINTER|NAVIGATION)\):\s*$/m.exec(mapper);
      if (!entry) continue;
      const viewports = [...mapper.matchAll(/^ {6}Viewport (INTERNAL|EXTERNAL|VIRTUAL): displayId=(-?\d+),[^\r\n]*\bisActive=\[([01])\][ \t]*$/gm)];
      const [view] = viewports.length === 1 ? viewports : [];
      metadata.push({readerId:Number(reader[1]), hubIds:ids, mode:entry[1],
        touchScreen:/^\s*DeviceType: TOUCH_SCREEN\s*$/m.test(mapper), displayId:view ? Number(view[2]) : null,
        active:view ? view[3] === '1' : null, viewportType:view?.[1] ?? null});
    }
  }
  const candidates = metadata.filter(m => m.touchScreen && m.mode === 'DIRECT' && m.active && m.displayId === primaryDisplayId);
  const unknownDirectMapping = metadata.some(m => m.touchScreen && m.mode === 'DIRECT' && m.active === null);
  let binding = null;
  if (candidates.length === 1 && !unknownDirectMapping && !/permission denied|could not open|could not get|no such file/i.test(inventory)) {
    const [mapper] = candidates;
    if (mapper.hubIds.length === 1) {
      const [hubId] = mapper.hubIds;
      const paths = hubs.filter(h => h.id === hubId && h.node);
      const inputs = devices.filter(d => paths.length === 1 && d.node === paths[0].node && d.mtX && d.mtY && d.tracking);
      if (inputs.length === 1) binding = {...mapper, hubId, node:inputs[0].node, kernelDirectFlag:inputs[0].direct};
    }
  }
  return {status:binding ? 'PRIMARY_TOUCH_BOUND' : 'PRIMARY_TOUCH_UNRESOLVED', metadata, binding};
}

function probe(serial) {
  assert.equal(serial, 'emulator-5556');
  const adb = (...args) => spawnSync(adbPath, ['-s', serial, ...args],
    {encoding:'utf8', windowsHide:true, timeout:10000, maxBuffer:1_024_000});
  const state = adb('shell', 'dumpsys', 'input');
  const inventory = adb('shell', 'getevent', '-lp');
  const result = {dumpsys_exit:state.status, inventory_exit:inventory.status, talkback_acceptance:false, operator_requested:false};
  try {
    assert([state, inventory].every(call => !call.error && call.status === 0 && !call.stderr?.trim()), 'Read-only inventory failed');
    const mapping = mapPrimaryTouch(state.stdout, inventory.stdout);
    Object.assign(result, mapping);
    if (!mapping.binding) return result;
    assert(/^\/dev\/input\/event\d{1,3}$/.test(mapping.binding.node));
    const observation = adb('shell', 'timeout', '3', 'getevent', '-lt', mapping.binding.node);
    result.observation_exit = observation.status;
    assert(!observation.error, 'Bounded observation did not finish');
    result.observation = summarizeTouchObservation({exitCode:observation.status, stdout:observation.stdout, stderr:observation.stderr});
    return {...result, status:'PRIMARY_TOUCH_STREAM_OPENED'};
  } catch (error) {
    return {...result, status:'PRIMARY_TOUCH_PROBE_FAILED', reason:error.message};
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  assert.deepEqual(process.argv.slice(2), ['--probe', 'emulator-5556']);
  const result = probe('emulator-5556');
  console.log(JSON.stringify(result));
  if (result.status !== 'PRIMARY_TOUCH_STREAM_OPENED') process.exitCode = 2;
}
