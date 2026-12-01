import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const nodePath = /^\/dev\/input\/event\d{1,3}$/;
const diagnostics = /permission denied|could not open|could not get|error|no such file/i;
const pin = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';

export function selectDirectTouchDevice(inventory) {
  assert(!diagnostics.test(inventory), 'Input inventory incomplete; no device selected');
  const candidates = [...inventory.matchAll(/^add device \d+: (\/dev\/input\/event\d{1,3})\r?\n([\s\S]*?)(?=^add device |$(?![\s\S]))/gm)]
    .filter(([, , block]) => ['INPUT_PROP_DIRECT', 'ABS_MT_POSITION_X', 'ABS_MT_POSITION_Y',
      'ABS_MT_TRACKING_ID'].every(label => new RegExp(`\\b${label}\\b`).test(block)));
  assert.equal(candidates.length, 1, 'Expected a unique direct multi-touch endpoint');
  return candidates[0][1];
}

export function summarizeTouchObservation({exitCode, stderr, stdout}) {
  assert(exitCode === 124 && !stderr.trim() && !diagnostics.test(stdout),
    'Input observation is not a verified Android timeout');
  const contacts = [];
  for (const line of stdout.split(/\r?\n/)) {
    const m = /^\[\s*(\d+)\.(\d{6})\]\s+EV_ABS\s+ABS_MT_TRACKING_ID\s+([\da-f]{8})\s*$/i.exec(line);
    if (!m) continue;
    const uptime_us = Number(m[1]) * 1e6 + Number(m[2]);
    assert(Number.isSafeInteger(uptime_us) && uptime_us >= (contacts.at(-1)?.uptime_us ?? 0), 'Device timestamp regressed');
    contacts.push({uptime_us, phase: /^ffffffff$/i.test(m[3]) ? 'end' : 'begin'});
  }
  return {status: contacts.length ? 'DEVICE_CONTACT_OBSERVED' : 'NO_CONTACT_OBSERVED', contacts,
    timebase: 'DEVICE_CLOCK_MONOTONIC', talkback_acceptance: false};
}

// Only called by the bounded ownership-checked R79 bootstrap. No root, no
// input injection, and no raw evdev stream (keys/positions) persists to disk.
function probe(serial) {
  assert.equal(serial, 'emulator-5556');
  const adb = (...args) => spawnSync(pin, ['-s', serial, ...args],
    {encoding: 'utf8', windowsHide: true, timeout: 8000, maxBuffer: 256 * 1024});
  const inventory = adb('shell', 'getevent', '-lp');
  let stage = 'inventory';
  try {
    assert(!inventory.error && inventory.status === 0 && !inventory.stderr.trim(),
      'getevent capability inventory unavailable for shell');
    const selected = selectDirectTouchDevice(inventory.stdout);
    assert(nodePath.test(selected));
    stage = 'bounded-observation';
    const observation = adb('shell', 'timeout', '3', 'getevent', '-lt', selected);
    assert(!observation.error, 'Host watchdog expired or capture failed');
    return {stage, selected, seconds:3, inventory_exit:inventory.status, observation_exit:observation.status,
      ...summarizeTouchObservation({exitCode:observation.status, stderr:observation.stderr, stdout:observation.stdout})};
  } catch (error) {
    // Only inventory is capability-level and never contains raw input events.
    const denial = [inventory.stdout, inventory.stderr].some(data => /permission denied/i.test(data ?? ''));
    return {stage, status: denial ? 'SHELL_PERMISSION_DENIED' : 'WITNESS_UNAVAILABLE', reason:error.message,
      inventory_exit:inventory.status, talkback_acceptance:false};
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  assert.deepEqual(process.argv.slice(2), ['--probe', 'emulator-5556']);
  const evidence = probe('emulator-5556');
  console.log(JSON.stringify(evidence));
  if (['SHELL_PERMISSION_DENIED', 'WITNESS_UNAVAILABLE'].includes(evidence.status)) process.exitCode = 2;
}
