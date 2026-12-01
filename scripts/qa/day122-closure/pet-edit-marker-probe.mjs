import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';

const [out, adb, serial] = process.argv.slice(2);
assert.equal(serial, 'emulator-5556');
assert(fs.existsSync(path.join(out, 'owner.json')), 'Missing owned bootstrap receipt');
const tag = 'D122_PET_EDIT';
const save = (name, bytes) => fs.writeFileSync(path.join(out, name), bytes, {flag:'wx'});
const commands = [];
function call(name, args) {
  const argv = ['-s', serial, ...args];
  const result = spawnSync(adb, argv, {windowsHide:true, timeout:8000, maxBuffer:4 * 1024 * 1024});
  save(name + '.stdout.log', result.stdout ?? '');
  save(name + '.stderr.log', result.stderr ?? '');
  commands.push({args:argv, name, exit:result.status, error:result.error?.message ?? null});
  assert(!result.error && result.status === 0, name + ' failed: ' + (result.error?.message ?? result.status));
  return (result.stdout ?? Buffer.alloc(0)).toString('utf8');
}
const base = ['logcat','-b','all','-v','epoch'];
const streamPath = path.join(out, 'stream.txt');
const stdout = fs.openSync(streamPath, 'wx');
const stderr = fs.openSync(path.join(out, 'stream.stderr.log'), 'wx');
const stream = spawn(adb, ['-s',serial,...base,'-T','1'], {windowsHide:true, stdio:['ignore',stdout,stderr]});
fs.closeSync(stdout);
fs.closeSync(stderr);
let streamError = null, ended = false;
stream.once('error', err => {streamError = err.message;});
const closed = new Promise(resolve => stream.once('close', (code, signal) => {ended = true; resolve({code,signal});}));
const token = randomUUID();
const markers = ['INFO_' + token, 'WARN_' + token];
const matches = (text, marker) => text.split(/\r?\n/u).filter(line => line.includes(marker));
let readback = '', snapshot = '', failure = null, stopped = null;
try {
  for (let i = 0; i < 50 && !fs.statSync(streamPath).size && !ended; i++) await pause(100);
  assert(!ended && fs.statSync(streamPath).size > 0, 'Host stream did not become ready');
  call('device-tag-level', ['shell','getprop','log.tag.' + tag]);
  call('write-info', ['shell','log','-p','i','-t',tag,markers[0]]);
  call('write-warn', ['shell','log','-p','w','-t',tag,markers[1]]);
  readback = call('device-tag-readback', ['shell','logcat','-d','-b','all','-v','epoch', tag + ':V','*:S']);
  for (let i = 0; i < 35 && !ended; i++) {
    snapshot = fs.readFileSync(streamPath,'utf8');
    if (markers.every(marker => matches(snapshot, marker).length)) break;
    await pause(100);
  }
} catch (error) {
  failure = error.message;
} finally {
  if (!ended && !stream.kill()) failure ??= 'Failed to stop owned ADB stream';
  const deadline = setTimeout(() => {failure ??= 'Owned stream stop deadline';}, 5000);
  deadline.unref();
  stopped = await Promise.race([closed, pause(5100, null, {ref:false})]);
  clearTimeout(deadline);
  if (stopped) snapshot = fs.readFileSync(streamPath, 'utf8');
  if (!stopped || streamError) failure ??= streamError ?? 'Owned ADB stream not closed';
  const observations = markers.map(marker => ({marker, device:matches(readback,marker), stream:matches(snapshot,marker)}));
  const diagnostic = {commands, observations, stopped, failure, package_installed:false, ui_test:false};
  save('marker-result.json', JSON.stringify(diagnostic, null, 2) + '\n');
  console.log(JSON.stringify({failure, observed:observations.map(x => [x.device.length,x.stream.length]), stopped}));
}
if (failure) process.exitCode = 1;
