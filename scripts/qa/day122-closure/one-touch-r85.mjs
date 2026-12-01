import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { mapPrimaryTouch } from './primary-touch.mjs';

const serial = 'emulator-5556';
const adb = 'C:/Users/duongnx/AppData/Local/Android/Sdk/platform-tools/adb.exe';
const endpoint = /^\/dev\/input\/event\d{1,3}$/u;

export function createOneTouchObserver(target, { armOnOpen = false } = {}) {
  assert(endpoint.test(target));
  let opened = false, armed = false, fault = null;
  const transitions = [];
  return {
    feed(line) {
      const open = /^add device \d+: (\/dev\/input\/event\d{1,3})$/u.exec(line.trim());
      if (open) {
        if (opened || open[1] !== target) fault = 'UNEXPECTED_OPEN_MARKER';
        else {
          opened = true;
          if (armOnOpen && !fault) { armed = true; return 'ARMED'; }
          return 'READY';
        }
      }
      if (line.includes('SYN_DROPPED')) fault = 'MISSING_INPUT_EVENTS';
      const event = /^\[\s*(\d+)\.(\d{6})\]\s+EV_ABS\s+ABS_MT_TRACKING_ID\s+([\da-f]{8})\s*$/iu.exec(line);
      if (!event) return;
      if (!opened || !armed) { fault = 'CONTACT_BEFORE_ADMISSION'; return; }
      const uptime = Number(event[1]) * 1e6 + Number(event[2]);
      if (!Number.isSafeInteger(uptime) || uptime < (transitions.at(-1)?.uptime ?? 0)) {
        fault = 'NON_MONOTONIC_CONTACT';
      }
      if (transitions.length < 3) transitions.push({ uptime, end: event[3].toLowerCase() === 'ffffffff' });
    },
    arm() {
      assert(opened && !armed && !fault);
      armed = true;
    },
    finish(code, stderr) {
      const boundary = { opened, armed, talkback_acceptance:false };
      if (!opened || fault || code !== 124 || stderr.trim()) return { ...boundary, status:'OBSERVER_FAILED',
        reason:fault ?? (!opened ? 'OPEN_MARKER_MISSING' : 'ABNORMAL_TERMINATION') };
      if (!armed) return { ...boundary, status:'OBSERVER_NOT_ARMED' };
      if (!transitions.length) return { ...boundary, status:'NO_CONTACT_OBSERVED' };
      const [start, end] = transitions;
      const duration = end?.uptime - start.uptime;
      if (transitions.length !== 2 || start.end || !end.end || duration <= 0 || duration > 750_000)
        return { ...boundary, status:'NOT_SINGLE_COMPLETE_TAP' };
      return { ...boundary, status:'DEVICE_TAP_OBSERVED',
        contact:{ began_us:start.uptime, ended_us:end.uptime, duration_us:duration } };
    },
  };
}

async function run(mode, out) {
  const direct = mode === '--operator-direct';
  const seconds = mode === '--smoke' ? 8 : direct ? 180 : 120;
  const query = (...args) => spawnSync(adb, ['-s', serial, ...args],
    { encoding:'utf8', windowsHide:true, timeout:10000, maxBuffer:1_024_000 });
  const admission = JSON.parse(fs.readFileSync(path.join(out,'window-admission.json'),'utf8'));
  assert.equal(admission.serial,serial);
  assert.equal(admission.result.status,'HOST_WINDOW_ADMITTED');
  const [input, inventory] = [query('shell','dumpsys','input'), query('shell','getevent','-lp')];
  assert([input,inventory].every(call => !call.error && call.status === 0 && !call.stderr.trim()));
  const mapping = mapPrimaryTouch(input.stdout,inventory.stdout);
  assert.equal(mapping.status,'PRIMARY_TOUCH_BOUND');
  const target = mapping.binding.node;
  const observer = createOneTouchObserver(target, { armOnOpen:direct });
  // -v3 is deliberately attached: getopt declares the print mask optional.
  // Android prints the exact device marker after opening the file, unbuffered.
  const args = ['-s',serial,'shell','timeout',String(seconds),'getevent','-v3','-l','-t',target];
  const child = spawn(adb,args,{ windowsHide:true, timeout:(seconds+10)*1000, stdio:['ignore','pipe','pipe'] });
  const receipt = (filename,value) => fs.writeFileSync(path.join(out,filename),
    JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  const challenge = randomUUID(), launched = Date.now();
  let openedAt = null, armedAt = null, fault = '', acknowledged = false, stderr = '';
  child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-4096); });
  const childClosed = new Promise(resolve => {
    child.once('error', () => { fault = 'OBSERVER_SPAWN_OR_WATCHDOG_ERROR'; });
    child.once('close', code => resolve(code));
  });
  const lines = createInterface({ input:child.stdout });
  lines.on('line', line => {
    const status = observer.feed(line);
    if (status !== 'READY' && status !== 'ARMED') return;
    openedAt = Date.now();
    if (status === 'ARMED') armedAt = openedAt;
    receipt('observer-ready.json',{ challenge, serial, target, ready_at_ms:openedAt,
      planned_end_at_ms:launched+seconds*1000, operator_expected:mode!=='--smoke', armed_at_ms:armedAt });
    console.log((status === 'ARMED' ? 'ONE_TOUCH_ARMED ' : 'ONE_TOUCH_DEVICE_OPEN ')+challenge);
  });
  const timer = setInterval(() => {
    if (!openedAt || acknowledged || mode !== '--operator') return;
    const ackFile = path.join(out,'operator-window-seen.json');
    if (!fs.existsSync(ackFile)) return;
    acknowledged = true;
    try {
      const ack = JSON.parse(fs.readFileSync(ackFile,'utf8'));
      assert.equal(ack.challenge,challenge);
      assert.equal(ack.window_seen,true);
      assert(Date.now() < launched+(seconds-35)*1000,'Insufficient time for one tap');
      observer.arm();
      armedAt = Date.now();
      console.log('ONE_TOUCH_ARMED '+challenge);
    } catch { fault = 'LIVE_OPERATOR_ADMISSION_REJECTED'; }
  },150);
  const code = await childClosed;
  clearInterval(timer);
  const summary = observer.finish(code,stderr||fault);
  const verdict = mode === '--smoke' && summary.status === 'OBSERVER_NOT_ARMED'
    ? 'LIVE_OBSERVER_READY_NO_OPERATOR' : summary.status;
  receipt('one-touch-result.json',{ status:verdict, serial, target, seconds, observation_exit:code,
    mode, challenge, opened_at_ms:openedAt, armed_at_ms:armedAt, summary,
    input_dispatched:false, talkback_acceptance:false });
  console.log('ONE_TOUCH_TERMINAL '+verdict);
  if (!['LIVE_OBSERVER_READY_NO_OPERATOR','DEVICE_TAP_OBSERVED'].includes(verdict)) process.exitCode=2;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const [, , mode,out] = process.argv;
  assert(process.argv.length===4 && ['--smoke','--operator','--operator-direct'].includes(mode) && path.isAbsolute(out));
  await run(mode,out);
}
