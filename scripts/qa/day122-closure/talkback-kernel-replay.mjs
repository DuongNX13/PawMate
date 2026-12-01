import assert from 'node:assert/strict';
import {verifyQ3Contacts} from './c3-q3-home.mjs';

// Android's getevent names every event in multi-device mode, but when given
// one device it names it once in the header. Do not infer it from blank logs.
export function selectedDeviceContacts({stdout, stderr, owner, actions, serial, node}) {
  assert.match(serial, /^emulator-\d+$/);
  assert.match(node, /^\/dev\/input\/event\d+$/);
  assert(Number.isInteger(owner.pid) && owner.pid > 0 && Number.isFinite(Date.parse(owner.start)));
  assert.match(owner.exe, /[\\/]adb\.exe$/i);
  assert.deepEqual(owner.args, ['-s', serial, 'shell', 'getevent', '-v3', '-lt', node]);
  assert(owner.command.endsWith(` -s ${serial} shell getevent -v3 -lt ${node}`));
  assert.equal(stderr.trim(), '', 'Kernel reader reported an error');
  const lines = stdout.trim().split(/\r?\n/);
  const header = lines.shift();
  assert.match(header, /^add device \d+: \/dev\/input\/event\d+$/);
  assert.equal(header.slice(header.indexOf(': ') + 2), node, 'Unexpected selected input device');
  assert(!lines.some(line => /\b(?:add|remove) device\b|\/dev\/input\/event\d+/i.test(line)), 'Ambiguous selected-device stream');
  assert(!/SYN_DROPPED|could not open|permission denied/i.test(stdout), 'Incomplete input stream');
  // Any tracking record must be well formed; never silently discard one.
  const normalized = lines.map(line => {
    if (!line.includes('ABS_MT_TRACKING_ID')) return line;
    const m = /^(\[\s*\d+\.\d{6}\])\s+EV_ABS\s+ABS_MT_TRACKING_ID\s+([\da-f]{8})\s*$/i.exec(line);
    assert(m, 'Malformed kernel tracking record');
    return `${m[1]} ${node}: EV_ABS ABS_MT_TRACKING_ID ${m[2]}`;
  });
  assert(actions.length && actions.every((a, index) => Number.isFinite(a.before) &&
    Number.isFinite(a.after) && a.after > a.before && (!index || a.before > actions[index - 1].after)),
  'Invalid/overlapping action windows');
  return verifyQ3Contacts(normalized.join('\n'), actions, node);
}
